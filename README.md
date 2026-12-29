# Pocket Office

Documents, spreadsheets, presentations and PDFs in the browser. Multi-file app (js/, css/, lib/, fonts/), no build step.

Status: DRAFT (draft + hidden in tools.js), counted as "coming soon" on the homepage. Not deployed until Troy says go.
Will live at: https://pocketoffice.useful-indeed.com/

- index.html has a strict Content-Security-Policy (own files only): no Google Analytics, no AdSense and no Google Fonts work here. That is the privacy promise of the app. Decide before launch.
- The Windows and Mac apps (1.2.3, made from this site) are in WORKSPACE-do-not-upload/test-installers/. The "Get the app" buttons use GitHub Releases: run deploy/release-pocketoffice-app.ps1 after every new build.
- css/splash.css + js/splash.js = start-up animation: once per visit on the website (not when a file is being opened), every launch in the desktop apps. Its markup is at the top of body in index.html.
- desktop-source/ (Electron) is in WORKSPACE-do-not-upload/originals/pocketoffice/.
- js/pdf.js = the PDF app (all MyPDF tools in one viewer). It uses lib/pdf*.js, lib/pdf-lib and lib/qpdf*, the same copies as MyPDF. The page policy allows 'wasm-unsafe-eval' and blob: only for qpdf (passwords); nothing can still be sent out.
- js/anim.js = PowerPoint animations and transitions: read, play, write.
- After adding a file, add it to FILES in sw.js and raise the number in V.
