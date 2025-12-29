# Build Instructions

## Prerequisites

- Node.js (v16 or higher)
- npm (comes with Node.js)

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Add Icons** (Required)
   - Add icon files to `src/assets/icons/`:
     - `icon16.png` (16x16)
     - `icon48.png` (48x48)
     - `icon128.png` (128x128)
   - Or temporarily comment out icon references in `manifest.json` for development

3. **Build the Extension**
   ```bash
   npm run build
   ```
   This will create the `public` directory with all built files.

## Development

For development with auto-rebuild on changes:
```bash
npm run dev
```

## Loading in Chrome

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Select the `public` directory (NOT the `src` directory)

## Testing

1. Navigate to https://twitter.com or https://x.com
2. Go to your "Replies" tab
3. Click the extension icon in the toolbar
4. Click "Start Cleaning"

## Troubleshooting

### Build Errors
- Make sure all dependencies are installed: `npm install`
- Check that TypeScript version is compatible
- Verify Node.js version is 16+

### Extension Not Loading
- Make sure you're loading the `public` directory, not `src`
- Check browser console for errors (F12)
- Verify manifest.json is valid

### Content Script Not Working
- Check that you're on twitter.com or x.com
- Open browser console (F12) and check for errors
- Verify content script is listed in manifest.json

### TypeScript Errors
- Run `npm run lint` to see linting errors
- Make sure all imports are correct
- Check that all required types are defined



