# Personalized Medication Safety & Adherence Assistant

React (Vite) prototype. Demo data only. Not medical advice.

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # production build in dist/

Structure
- src/data/catalog.js: medicine catalog and the deterministic rule engine (interactions, duplicates, allergies)
- src/components/Dashboard.jsx: interactive dashboard (schedule, adherence, safety checker, alerts, Care Circle, refills, allergies)
- src/components/Sections.jsx: features, how it works, Care Circle, about, FAQ, CTA, footer
- src/components/Illustrations.jsx: inline SVG artwork (swap for real photos by replacing these components)
- src/styles.css: design tokens (light and dark) and all styling
