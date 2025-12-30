# Map Draw

A modern, high-performance React application for drawing shapes on a map with advanced editing capabilities.

![Demo](https://via.placeholder.com/800x450?text=Map+Draw+Demo)

## Features

*   **Advanced Drawing Tools**:
    *   **Draw**: Create freehand lines and shapes with customizable stroke width, color, and smoothness.
    *   **Straight/Curved**: Switch between straight polygon lines or smooth Bezier curves.
    *   **Erase**: Precision eraser tool with visual feedback.
    *   **Pan**: Navigate the map without editing using the Pan tool.
*   **Editable Shapes**:
    *   **Draggable Points**: Fine-tune your shapes by dragging individual points.
    *   **Right-Click Edit**: Right-click any finished shape to "pick it up" and continue editing or reshaping it.
*   **Customization**:
    *   **Styles**: Adjustable stroke colors (black, white, blue, red, green, orange) and widths.
    *   **Smoothness**: Configurable filtering for curved lines.
*   **Save & Load**:
    *   **Save as JSON**: Export your project state to a JSON file to save your work.
    *   **Load Project**: Restore your workspace instantly by loading a `.json` project file.
    *   **Export PNG**: Capture high-resolution screenshots of your map art.
*   **Search**: Integrated OpenStreetMap Nominatim search to quickly jump to any location.
*   **Undo/Redo**: Full history support for all drawing actions.

## Tech Stack

*   **Frontend**: React (TypeScript) via Vite
*   **Map Engine**: Leaflet / React-Leaflet
*   **Styling**: Tailwind CSS
*   **Geometry**: Turf.js (for smoothing and buffering)
*   **Icons**: Lucide React
*   **Export**: html2canvas

## Getting Started

1.  **Install dependencies**:
    ```bash
    pnpm install
    ```

2.  **Start the development server**:
    ```bash
    pnpm dev
    ```

3.  **Build for production**:
    ```bash
    pnpm build
    ```

## Docker

You can also run the application using Docker:

1.  **Build and Run**:
    ```bash
    docker compose up -d --build
    ```

2.  **Access**:
    Open [http://localhost:8080](http://localhost:8080) in your browser.


## Usage Controls

*   **Left Click**: Draw point / Select tool.
*   **Drag**: Pan map (in Pan mode) or Draw freehand (in Draw mode).
*   **Right Click**: Edit a finished shape.
*   **Spacebar**: Hold to temporarily switch to Pan tool.
