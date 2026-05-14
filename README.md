# PDM Dataset Creation Tool

This repository contains a full-stack web application designed for creating predictive maintenance datasets. It allows domain experts to upload ultrasound `.wav` audio recordings (or `.zip` archives/folders containing them) collected from motors under different operating conditions and fault states. Users can listen to the audio, view its waveform, assign technical descriptions, and apply condition tags (e.g., Normal, Bearing Fault, Overheating). 

The tool automatically renames files upon annotation to ensure a structured dataset (e.g., `bearing_fault_1.wav`) and generates a centralized `metadata.json` file. Finally, the annotated dataset can be downloaded as a zip archive.

## Features
- **Upload:** Drag-and-drop support for folders, multiple `.wav` files, or `.zip` archives.
- **Annotation Workspace:** File listing, audio playback with WaveSurfer.js, playback speed controls (0.5x, 1x, 2x), condition tagging, and description editor.
- **Auto-Renaming:** Automatically renames files based on the selected condition tag and maintains a unique index.
- **Metadata Generation:** Automatically maintains a `metadata.json` tracking all files, descriptions, tags, and timestamps.
- **Summary Dashboard:** Analytics on dataset progress, category breakdown, and one-click dataset download.

---

## Prerequisites

Before running the application, ensure you have the following installed on your system:
- **Node.js** (v18.x or higher)
- **npm** (Node Package Manager)

### Verifying Installation
Open a terminal (or Command Prompt/PowerShell) and run:
```bash
node -v
npm -v
```
If you don't have Node.js installed, download the LTS version from [nodejs.org](https://nodejs.org/).

---

## Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Elicius-Energy/pdm_dataset_creation.git
   cd pdm_dataset_creation
   ```

2. **Install Backend Dependencies:**
   ```bash
   cd backend
   npm install
   cd ..
   ```

3. **Install Frontend Dependencies:**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

---

## Running the Application

You will need to run both the frontend and the backend servers simultaneously. You can do this by opening two separate terminal windows (Command Prompt/PowerShell on Windows, or Terminal on Ubuntu).

### Terminal 1: Start the Backend API

**For Windows / Ubuntu:**
```bash
# Navigate to the backend folder from the project root
cd backend

# Start the server
npm start
```
*The backend server will start running on `http://localhost:4000`.*

### Terminal 2: Start the Frontend UI

**For Windows / Ubuntu:**
```bash
# Navigate to the frontend folder from the project root
cd frontend

# Start the development server
npm run dev
```
*The frontend application will start running on `http://localhost:5173`.*

---

## How to Use the Tool

1. **Open the App:** Navigate to `http://localhost:5173` in your web browser.
2. **Upload Audio:** On the home page, drag and drop `.wav` files, a folder containing `.wav` files, or a `.zip` file into the upload zone. You can also click the zone to open a file browser.
3. **Annotate Data:**
   - Click "Start Annotating" or navigate to the "Annotate" tab.
   - Select an audio file from the left sidebar.
   - Use the playback controls to listen to the audio and view its waveform.
   - Write a technical description of the motor condition in the text area.
   - Select the appropriate condition tag (e.g., Normal, Bearing Fault, Overheating) or add your own custom tags.
   - Click "Save Annotation". The file will be automatically renamed and saved.
4. **Download Dataset:**
   - Navigate to the "Summary" tab.
   - Review your annotation progress and the breakdown of tags.
   - Click "Download ZIP" to download your finalized dataset. This ZIP file will contain all renamed `.wav` files and the centralized `metadata.json` file.

---

## Notes
- Do not manually delete the `backend/uploads` directory while the server is running, as it stores the working files and the `metadata.json`. Use the **Reset** button on the Summary page to safely clear the dataset.
- The supported audio format is strictly `.wav`.
