# MindScape AI - Interactive Knowledge Universe Explorer

MindScape AI is a production-ready web application that transforms documents, code folders, images, and GitHub repositories into a visual, self-organizing **3D Knowledge Galaxy**. 

Instead of reading raw files, users interactively explore concepts via 2D/3D maps, learn using vertical evolution timelines, chat with citations grounded directly in their documents, challenge their understanding using quiz/flashcard generators, and track weekly progress on analytic heatmaps.

---

## 🌌 Core Features

1. **Multi-Source Ingestion Console**: Accepts PDFs, Word Documents (`.docx`), Plain Text (`.txt`), Markdown (`.md`), Images (using Gemini multimodal base64), ZIP folders, and public GitHub repository URL cloning.
2. **Concept Extraction & Relations Map**: Google Gemini extracts important concepts (nodes) and connection descriptions (edges) which are distributed in Concentric Orbit Rings based on AI importance weights.
3. **Citation-Grounded Chat**: Context-aware RAG querying. Gemini scans raw workspace documents and cites specific quotes, which can be reviewed by clicking custom source markers.
4. **Interactive Quizzes**: Auto-generated MCQ, Fill-in-the-blank, and Code-assessment sheets graded with complete correct-answer reviews.
5. **Study Flashcard Deck**: Interactive 3D flip card recall challenges with difficulty weights and bookmark storage.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite, TypeScript, TailwindCSS v3.4, Zustand (state engine), Framer Motion, React Flow, Three.js (galaxy particle space), Recharts, Axios.
- **Backend**: Pure Java 25 (LTS) compiled on JDK 21+ compiler target, Javalin v6.3.0 (API server), SQLite JDBC, Auth0 JWT, BCrypt (hashing), SLF4J, Apache PDFBox (PDF parser), Apache POI (DOCX parser).
- **AI Integration**: Google Gemini 1.5 Flash API.

---

## 📂 Project Directory Structure

```text
PP/
├── backend/
│   ├── src/main/java/com/mindscape/
│   │   ├── ai/GeminiService.java          # Gemini API client & Prompt schemas
│   │   ├── auth/AuthController.java       # User Auth endpoints (Signup/Login)
│   │   ├── chat/ChatController.java       # Threaded RAG Chat with citations
│   │   ├── galaxy/GalaxyController.java   # Concept maps, timeline & stats
│   │   ├── ingestion/IngestionController.java # Multi-format parser (PDF, POI, ZIP)
│   │   ├── project/ProjectController.java # Workspace project CRUD
│   │   ├── study/StudyController.java     # Flashcard bookmarks & Quiz evaluation
│   │   ├── App.java                       # Javalin core launcher & routes
│   │   ├── Config.java                    # Environment Dotenv loader
│   │   ├── Database.java                  # SQLite migrations & Demo seeds
│   │   └── JwtService.java                # Auth0 JWT tokens engine
│   └── pom.xml                            # Maven configurations
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── galaxy/GalaxyBackground.tsx # Three.js rotating galaxy canvas
│   │   │   └── layout/DashboardLayout.tsx # Workspace Sidebar & Navigation layout
│   │   ├── pages/
│   │   │   ├── auth/LoginPage.tsx          # Login panels & credentials checks
│   │   │   ├── auth/SignupPage.tsx         # Account registration page
│   │   │   ├── landing/LandingPage.tsx     # Landing panel & Pricing cards
│   │   │   └── dashboard/
│   │   │       ├── AnalyticsView.tsx       # Recharts weekly activity logs
│   │   │       ├── BookmarksView.tsx       # Saved concepts & chats lists
│   │   │       ├── ChatView.tsx            # AI retrieval with citations popovers
│   │   │       ├── DashboardOverview.tsx   # Project stats & File corpus
│   │   │       ├── FlashcardView.tsx       # 3D Flip revision cards deck
│   │   │       ├── GraphView.tsx           # React Flow concentric orbit layout
│   │   │       ├── QuizView.tsx            # MCQ exam forms and scores summary
│   │   │       ├── SettingsView.tsx        # Workspace rename & Danger deletion
│   │   │       ├── TimelineView.tsx        # Vertical evolution milestone panels
│   │   │       └── UploadView.tsx          # File dropzone & logs terminal
│   │   ├── services/api.ts                 # Axios API request interceptor
│   │   ├── store/useStore.ts               # Zustand global state manager
│   │   ├── App.tsx                         # Router definitions
│   │   ├── index.css                       # Glowing border animations & scrollbar
│   │   └── main.tsx                        # DOM render root
│   ├── tailwind.config.js                  # Cyber theme styling colors config
│   └── tsconfig.app.json                   # Compiler rules
│
└── maven/                                  # Local Maven binaries container
```

---

## 🚀 Setting Up Locally

### Prerequisites
- **Java JDK 21+** (Java 25 LTS recommended)
- **Node.js v18+** & **npm**

---

### Step 1: Configure Environment Variables

Create a `.env` file in the `backend/` root directory:
```env
PORT=7000
DB_PATH=data/mindscape.db
JWT_SECRET=your-super-secret-key-change-me
GEMINI_API_KEY=your_actual_google_gemini_api_key
```

---

### Step 2: Compile & Run Backend APIs

Navigate to the `backend/` directory and compile dependencies:
```bash
cd backend
..\maven\apache-maven-3.9.6\bin\mvn.cmd clean compile
```

Launch the Javalin server:
```bash
..\maven\apache-maven-3.9.6\bin\mvn.cmd exec:java
```
The server will boot and connect to SQLite database at `http://localhost:7000`.

---

### Step 3: Run React Frontend

Navigate to the `frontend/` directory and install dependencies:
```bash
cd ../frontend
npm install
```

Launch the Vite hot-reloading development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser to view the application.

---

## 🔒 Demo Credentials

The database automatically seeds a sample workspace project called **"Distributed Systems Galaxy"** with pre-configured nodes and timelines.

- **Username**: `demo@mindscape.ai`
- **Password**: `mindscape123`

---

## ☁️ Deployment Instructions

### Frontend (Vercel)
1. Install Vercel CLI: `npm install -g vercel`.
2. Navigate to `frontend/`.
3. Set your production Backend URL in `.env.production` or directly via environment settings:
   `VITE_API_URL=https://your-backend-render-url.onrender.com/api/v1`
4. Run `vercel` and follow prompts.

### Backend (Render)
1. Create a Web Service on Render pointing to your codebase.
2. Set Environment parameters:
   - Key: `PORT` | Value: `8080`
   - Key: `GEMINI_API_KEY` | Value: `(Your Gemini Token)`
   - Key: `JWT_SECRET` | Value: `(Your Security String)`
3. Configure build commands:
   - Build Command: `mvn clean package`
   - Start Command: `java -jar target/mindscape-ai-backend-1.0.0.jar`
