# Python Runner Plugin for StreamDock/Stream Deck

Run Python scripts with one tap from your StreamDock, AmpliGame, or Elgato Stream Deck.

![Python Runner](com.smereddy.pythonrunner.sdPlugin/images/python.svg)

## Features

- **Run Python Script**: Execute any Python script with visual feedback and notifications
- **Silent Mode**: Run scripts without any notifications (perfect for background tasks)
- **Show Output Mode**: Display script output in a notification

## Compatibility

| Device | Supported |
|--------|-----------|
| AmpliGame StreamDock (D6) | ✅ |
| AmpliGame HotSpot | ✅ |
| Elgato Stream Deck | ✅ |
| Elgato Stream Deck Mini | ✅ |
| Elgato Stream Deck XL | ✅ |
| Elgato Stream Deck + | ✅ |

## Installation

### For AmpliGame/HotSpot StreamDock

1. Download the latest release
2. Double-click the `.streamDockPlugin` file
3. StreamDock will install it automatically

### For Elgato Stream Deck

1. Download the latest release
2. Double-click the `.streamDeckPlugin` file
3. Stream Deck software will install it automatically

## Configuration

Drag the action to a button and configure:

| Setting | Description |
|---------|-------------|
| **Script Path** | Full path to your Python script (e.g., `/Users/you/scripts/my_script.py`) |
| **Arguments** | Optional command-line arguments (space-separated) |
| **Python Path** | Custom Python interpreter path (leave empty for system Python) |
| **Working Directory** | Directory to run the script from (defaults to script's directory) |

### Using Virtual Environments

To use a virtualenv or conda environment, specify the full path to the Python interpreter:

```
/path/to/venv/bin/python
/Users/you/miniconda3/envs/myenv/bin/python
```

## Action Types

### Run Python Script
- Shows success/failure notification
- Displays checkmark on success, alert on failure

### Run Script (Silent)
- No notifications
- Visual feedback only (checkmark/alert)

### Run Script (Show Output)
- Shows first 150 characters of script output
- Useful for scripts that return status information

## Requirements

- Python 3.x installed on your system
- StreamDock or Stream Deck software
- Node.js (bundled with StreamDock)

## Building from Source

```bash
# Clone the repository
git clone https://github.com/smereddy/streamdock-python-runner.git
cd streamdock-python-runner

# Install dependencies
cd com.smereddy.pythonrunner.sdPlugin/plugin
npm install

# The plugin is now ready for use
```

## Example Scripts

### Simple Notification
```python
#!/usr/bin/env python3
print("Hello from Python!")
```

### Launch Application
```python
#!/usr/bin/env python3
import subprocess
subprocess.run(["open", "-a", "Calculator"])
```

### Toggle Dark Mode (macOS)
```python
#!/usr/bin/env python3
import subprocess
subprocess.run([
    "osascript", "-e",
    'tell app "System Events" to tell appearance preferences to set dark mode to not dark mode'
])
```

## Troubleshooting

### Script not running
- Check the script path is correct and absolute
- Verify the script has execute permissions (`chmod +x script.py`)
- Check Python is installed and accessible

### Wrong Python version
- Specify the full path to the Python interpreter in settings
- Use virtualenv path for project-specific dependencies

### No notifications on macOS
- Check System Preferences > Notifications > Script Editor is enabled
- Try running the script directly in Terminal first

## License

MIT License - see [LICENSE](LICENSE) for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Credits

Created by [smereddy](https://github.com/smereddy)
