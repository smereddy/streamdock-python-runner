/**
 * Python Runner Plugin for StreamDock/Stream Deck
 * Execute Python scripts with one tap
 *
 * Based on StreamDock SDK Node.js template
 * https://github.com/MiraboxSpace/StreamDock-Plugin-SDK
 */

const { spawn } = require('child_process');
const { exec } = require('child_process');
const path = require('path');
const WebSocket = require('ws');

const isMac = process.platform === 'darwin';

// Store settings per context (each button instance)
const contextSettings = new Map();

class PythonRunnerPlugin {
  constructor() {
    this.ws = null;
    this.port = null;
    this.pluginUUID = null;
    this.registerEvent = null;
    this.info = null;
  }

  /**
   * Parse command-line arguments from StreamDock
   * Format: --port {n} --pluginUUID {uuid} --registerEvent {event} --info {json}
   */
  parseArgs() {
    const args = process.argv.slice(2);
    for (let i = 0; i < args.length; i++) {
      switch (args[i]) {
        case '-port':
        case '--port':
          this.port = args[++i];
          break;
        case '-pluginUUID':
        case '--pluginUUID':
          this.pluginUUID = args[++i];
          break;
        case '-registerEvent':
        case '--registerEvent':
          this.registerEvent = args[++i];
          break;
        case '-info':
        case '--info':
          try {
            this.info = JSON.parse(args[++i]);
          } catch (e) {
            console.error('Failed to parse info:', e);
          }
          break;
      }
    }
  }

  /**
   * Connect to StreamDock WebSocket server
   */
  connect() {
    this.parseArgs();

    if (!this.port) {
      console.error('No port specified. Args:', process.argv);
      return;
    }

    console.log(`Connecting to StreamDock on port ${this.port}`);
    this.ws = new WebSocket(`ws://127.0.0.1:${this.port}`);

    this.ws.on('open', () => {
      console.log('Connected to StreamDock');
      this.register();
    });

    this.ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleMessage(message);
      } catch (e) {
        console.error('Failed to parse message:', e);
      }
    });

    this.ws.on('error', (error) => {
      console.error('WebSocket error:', error.message);
    });

    this.ws.on('close', () => {
      console.log('Disconnected from StreamDock');
      // Attempt reconnect after 5 seconds
      setTimeout(() => this.connect(), 5000);
    });
  }

  /**
   * Register plugin with StreamDock
   */
  register() {
    const message = {
      event: this.registerEvent,
      uuid: this.pluginUUID
    };
    this.send(message);
    console.log('Registered with StreamDock');
  }

  /**
   * Handle incoming WebSocket messages
   */
  handleMessage(message) {
    const { event, action, context, payload, device } = message;

    console.log(`Event: ${event}, Action: ${action}, Context: ${context}`);

    switch (event) {
      case 'keyDown':
        // Button was pressed - run the script
        this.onKeyDown(action, context, payload);
        break;

      case 'keyUp':
        // Button was released
        break;

      case 'willAppear':
        // Action instance appeared on deck - store settings
        if (payload && payload.settings) {
          contextSettings.set(context, payload.settings);
          console.log(`Settings loaded for ${context}:`, payload.settings);
        }
        break;

      case 'willDisappear':
        // Action instance removed from deck - clean up
        contextSettings.delete(context);
        break;

      case 'didReceiveSettings':
        // Settings updated from Property Inspector
        if (payload && payload.settings) {
          contextSettings.set(context, payload.settings);
          console.log(`Settings updated for ${context}:`, payload.settings);
        }
        break;

      case 'sendToPlugin':
        // Custom message from Property Inspector
        console.log('Message from PI:', payload);
        break;

      case 'propertyInspectorDidConnect':
        // PI opened - send current settings
        const settings = contextSettings.get(context) || {};
        this.sendToPropertyInspector(context, settings);
        break;

      case 'propertyInspectorDidDisconnect':
        // PI closed
        break;

      default:
        console.log(`Unhandled event: ${event}`);
    }
  }

  /**
   * Handle button press
   */
  onKeyDown(action, context, payload) {
    const settings = contextSettings.get(context) || {};

    // Determine behavior based on action type
    const silent = action === 'com.smereddy.pythonrunner.runsilent';
    const showOutput = action === 'com.smereddy.pythonrunner.runwithoutput';

    this.runScript(context, settings, { silent, showOutput });
  }

  /**
   * Execute Python script
   */
  runScript(context, settings, options = {}) {
    const {
      scriptPath = '',
      arguments: scriptArgs = '',
      pythonPath = '',
      workingDir = ''
    } = settings;

    const { silent = false, showOutput = false } = options;

    // Validate script path
    if (!scriptPath || !scriptPath.trim()) {
      this.showAlert(context);
      if (!silent) {
        this.notify('Python Runner', 'No script path configured. Click the button to configure.');
      }
      return;
    }

    // Determine Python executable
    let pythonExe = pythonPath && pythonPath.trim()
      ? pythonPath.trim()
      : (isMac ? 'python3' : 'python');

    // Build arguments array
    const args = scriptArgs
      ? scriptArgs.split(' ').filter(arg => arg.trim())
      : [];
    const fullArgs = [scriptPath.trim(), ...args];

    // Execution options
    const execOptions = {
      cwd: workingDir && workingDir.trim()
        ? workingDir.trim()
        : path.dirname(scriptPath.trim()),
      env: { ...process.env },
      shell: true
    };

    console.log(`Executing: ${pythonExe} ${fullArgs.join(' ')}`);
    console.log(`Working directory: ${execOptions.cwd}`);

    // Spawn the process
    const child = spawn(pythonExe, fullArgs, execOptions);

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      console.log(`Script exited with code ${code}`);

      if (code === 0) {
        this.showOk(context);
        if (!silent) {
          if (showOutput && stdout.trim()) {
            const output = stdout.trim().substring(0, 150);
            this.notify('Script Output', output);
          } else {
            this.notify('Python Runner', 'Script completed successfully');
          }
        }
      } else {
        this.showAlert(context);
        if (!silent) {
          const errorMsg = stderr.trim() || stdout.trim() || `Exit code: ${code}`;
          this.notify('Script Failed', errorMsg.substring(0, 150));
        }
      }
    });

    child.on('error', (error) => {
      console.error('Spawn error:', error);
      this.showAlert(context);
      if (!silent) {
        this.notify('Script Error', error.message);
      }
    });
  }

  /**
   * Show macOS/Windows notification
   */
  notify(title, message) {
    // Escape quotes for shell
    const safeTitle = title.replace(/'/g, "'\\''");
    const safeMessage = message.replace(/'/g, "'\\''").replace(/\n/g, ' ');

    if (isMac) {
      const script = `display notification '${safeMessage}' with title '${safeTitle}'`;
      exec(`osascript -e "${script}"`, (err) => {
        if (err) console.error('Notification error:', err.message);
      });
    } else {
      // Windows toast notification via PowerShell
      const ps = `
        Add-Type -AssemblyName System.Windows.Forms
        $notify = New-Object System.Windows.Forms.NotifyIcon
        $notify.Icon = [System.Drawing.SystemIcons]::Information
        $notify.Visible = $true
        $notify.ShowBalloonTip(3000, '${safeTitle}', '${safeMessage}', 'Info')
      `;
      exec(`powershell -Command "${ps.replace(/\n/g, ';')}"`, (err) => {
        if (err) console.error('Notification error:', err.message);
      });
    }
  }

  /**
   * Show checkmark on button (success)
   */
  showOk(context) {
    this.send({
      event: 'showOk',
      context: context
    });
  }

  /**
   * Show alert on button (error)
   */
  showAlert(context) {
    this.send({
      event: 'showAlert',
      context: context
    });
  }

  /**
   * Send message to Property Inspector
   */
  sendToPropertyInspector(context, payload) {
    this.send({
      event: 'sendToPropertyInspector',
      context: context,
      payload: payload
    });
  }

  /**
   * Send message to StreamDock
   */
  send(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }
}

// Start the plugin
console.log('Python Runner Plugin starting...');
const plugin = new PythonRunnerPlugin();
plugin.connect();
