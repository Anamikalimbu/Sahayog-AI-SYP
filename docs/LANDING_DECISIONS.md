# Architectural & Design Decisions: Sahayog AI Public Landing Page

This document logs design choices, structural adaptations, translations, and architectural defaults chosen while implementing the **Wireframe 1 - Landing Page** for **Sahayog AI**.

---

## 1. Structural Adaptations from Wireframe

### ADR-LP-001: Addition of Dedicated `#about` Section
- **Context:** The wireframe top header navigation includes four links: `HOME`, `ABOUT`, `FEATURES`, `CONTACT`. However, in the greyscale wireframe body, there was no separate block labelled "About" (the wireframe transitioned directly from Hero to How It Works, Who It's For, Key Features, Live Map, Safety/Alerts, PWA Band, and Footer).
- **Decision:** Added a distinct, well-structured `<AboutSection id="about" />` directly following How It Works.
- **Content:** Outlines the origin of Sahayog AI in the context of Nepal's monsoon flash flood, landslide, and seismic vulnerabilities. It explicitly details who the platform serves (citizens, field volunteers, coordinators, relief agencies) and reinforces the **Human-in-the-Loop guarantee** (AI assists; human coordinators always authorize dispatch and duplicate mergers).

### ADR-LP-002: Enhancement of Contact Form Message Area
- **Context:** The footer contact box in the wireframe showed input fields for Name, Email, and a SEND button without an explicit message textarea.
- **Decision:** Added a 3-line message textarea field (`message`) along with a hidden honeypot field (`honeypot`) for automated bot trapping and IP rate limiting (max 5 submissions per 10 minutes per IP). A contact form without a message field is unusable for citizen feedback.

### ADR-LP-003: Accessible "View as List" Alternative for the Live Map
- **Context:** Wireframe 1 shows a Leaflet map with three stat cards on the right.
- **Decision:** Added a segmented view control toggle allowing users to switch between the interactive Leaflet map and a semantic, screen-reader accessible incident list view. This ensures compliance with WCAG 2.1 AA and enables seamless navigation for users with screen readers or low-bandwidth connections.

---

## 2. Visual Identity & Color Palette

The wireframe is monochromatic greyscale. The following visual design system was established:
- **Primary Humanitarian Navy/Teal (`#0284c7`, `#0f172a`):** Conveys calm, governmental authority, dependability, and emergency stability.
- **Warning Amber (`#f59e0b`, `#d97706`):** Used for non-life-threatening warnings, flood/landslide advisories, and the non-dismissible top emergency banner.
- **Emergency Crimson (`#dc2626`):** Reserved exclusively for **critical priority incidents** and direct danger warnings. Never used generically.
- **Relief Emerald (`#10b981`):** Indicates verified status, resolved reports, and available emergency supplies.
- **Typography & Devanagari:** System fonts optimized for Latin and Devanagari Unicode glyphs (`system-ui, -apple-system, sans-serif`).

---

## 3. Privacy & Geospatial Snapping

### ADR-LP-004: ~500m Grid Coordinate Snapping on Public API
- **Context:** Public exposure of exact household GPS coordinates during crises creates security and privacy hazards.
- **Decision:** The endpoint `GET /api/v1/public/map` snaps all coordinates to a coarse $0.005^\circ$ grid (~500 meters):
  $$\text{snapped\_coord} = \text{round}\left(\frac{\text{coord}}{0.005}\right) \times 0.005$$
  Furthermore, reporter names, telephone numbers, and raw text are excluded from the public GeoJSON payload. Only opaque identifiers (`INC-xxxx`), crisis type, district name, severity label, and created timestamp are provided.

---

## 4. Offline Resilience & Fallback Data Strategy

### ADR-LP-005: Static Bundled Fallback
- **Context:** In severe natural disasters, cellular infrastructure may fail, causing API calls to timeout.
- **Decision:** All critical public information (Official Emergency numbers 100, 101, 102; 12 bilingual safety tips; offline alert notices; emergency disclaimers) is bundled directly in `frontend/lib/fallbackData.js`. If the backend is unreachable or the device is offline, the page automatically switches to cached data with an ambient notification banner ("Showing saved offline telemetry data"), preventing any blank sections or crashes.

---

## 5. Nepali Language (नेपाली) Translations Log

The following authentic Nepali phrases were authored for native fluency:

| English String | Nepali Wording | Cultural & Technical Context |
|---|---|---|
| AI Assisted Community Crisis Intelligence | एआई-आधारित सामुदायिक विपद् गुप्तचर तथा प्रतिकार्य प्रणाली | Standard NDRRMA disaster risk reduction terminology |
| Turn scattered crisis reports into verified, prioritised, resource-linked action | विपद्का छरिएका सूचनाहरूलाई प्रमाणित, प्राथमिकीकरण र स्रोत-सम्बन्धित कार्यमा रूपान्तरण गर्नुहोस् | Clear, actionable phrasing for citizens |
| In an emergency, call local emergency services first. Sahayog AI supports coordination, it does not replace official responders. | आपतकालीन अवस्थामा, सर्वप्रथम स्थानीय आपतकालीन सेवाहरूलाई सम्पर्क गर्नुहोस्। सहयोग एआईले समन्वयमा मद्दत गर्दछ, सरकारी उद्धारकर्ताको विकल्प होइन। | Essential life-safety disclaimer banner |
| Nepal Police: 100 | नेपाल प्रहरी: १०० | Official national hotline |
| Fire Service: 101 | दमकल (अग्निनियन्त्रण): १०१ | Official fire rescue hotline |
| Ambulance: 102 | एम्बुलेन्स: १०२ | Official emergency medical hotline |
| Drop, Cover, and Hold On beneath sturdy furniture | भुइँचालोको धक्का महसुस हुनासाथ भुइँमा निहुरिनुहोस्, बलियो टेबलमुनि टाउको छोप्नुहोस् र समात्नुहोस् | Recognized international standard earthquake drill |
| Never attempt to walk, swim, or drive through flowing floodwaters | बगिरहेको बाढीको पानीमा हिँड्ने, पौडी खेल्ने वा गाडी चलाउने प्रयास कहिल्यै नगर्नुहोस् | Flood swiftwater warning |
| Run perpendicular to the slide path, never downhill | पहिरो आउन थालेमा त्यसको सिधा बाटोबाट दायाँ वा बायाँतर्फ भाग्नुहोस्, तलतिर नदौडिनुहोस् | Life-saving landslide evasion guidance |
