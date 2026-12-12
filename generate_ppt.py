from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# Color Palette - Modern Clinical Tech
BG_LIGHT = RGBColor(248, 250, 252)      # #F8FAFC
NAVY_DARK = RGBColor(15, 23, 42)        # #0F172A
SLATE_TEXT = RGBColor(51, 65, 85)       # #334155
MUTED_TEXT = RGBColor(100, 116, 139)    # #64748B
ACCENT_BLUE = RGBColor(14, 165, 233)    # #0EA5E9
ACCENT_VIOLET = RGBColor(139, 92, 246)  # #8B5CF6
ACCENT_TEAL = RGBColor(20, 184, 166)    # #14B8A6
WHITE = RGBColor(255, 255, 255)
CARD_BORDER = RGBColor(226, 232, 240)   # #E2E8F0

FONT_FAMILY = "Segoe UI"


def set_slide_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_header(slide, title_text, subtitle_text, slide_num, total_slides=11):
    # Top accent bar
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.1))
    bar.fill.solid()
    bar.fill.fore_color.rgb = ACCENT_BLUE
    bar.line.fill.background()

    # Title
    title_box = slide.shapes.add_textbox(Inches(0.7), Inches(0.32), Inches(11.0), Inches(0.6))
    tf = title_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = title_text
    p.font.name = FONT_FAMILY
    p.font.size = Pt(28)
    p.font.bold = True
    p.font.color.rgb = NAVY_DARK

    # Subtitle
    sub_box = slide.shapes.add_textbox(Inches(0.7), Inches(0.88), Inches(11.5), Inches(0.35))
    tf_sub = sub_box.text_frame
    tf_sub.word_wrap = True
    p_sub = tf_sub.paragraphs[0]
    p_sub.text = subtitle_text
    p_sub.font.name = FONT_FAMILY
    p_sub.font.size = Pt(14)
    p_sub.font.color.rgb = ACCENT_BLUE

    # Divider line
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.7), Inches(1.3), Inches(11.933), Inches(0.02))
    line.fill.solid()
    line.fill.fore_color.rgb = CARD_BORDER
    line.line.fill.background()

    # Footer
    footer_box = slide.shapes.add_textbox(Inches(0.7), Inches(7.05), Inches(9.0), Inches(0.3))
    fp = footer_box.text_frame.paragraphs[0]
    fp.text = "MediScan AI  |  Intelligent Medicine, Report & Disease Analysis Platform"
    fp.font.name = FONT_FAMILY
    fp.font.size = Pt(10)
    fp.font.color.rgb = MUTED_TEXT

    num_box = slide.shapes.add_textbox(Inches(11.5), Inches(7.05), Inches(1.133), Inches(0.3))
    np = num_box.text_frame.paragraphs[0]
    np.alignment = PP_ALIGN.RIGHT
    np.text = f"{slide_num} / {total_slides}"
    np.font.name = FONT_FAMILY
    np.font.size = Pt(10)
    np.font.bold = True
    np.font.color.rgb = MUTED_TEXT


def add_card(slide, left, top, width, height, title=None, bullets=None, accent=ACCENT_BLUE):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    card.adjustments[0] = 0.03
    card.fill.solid()
    card.fill.fore_color.rgb = WHITE
    card.line.color.rgb = CARD_BORDER
    card.line.width = Pt(1)

    # Left accent strip
    strip = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top + 0.12), Inches(0.07), Inches(height - 0.24))
    strip.fill.solid()
    strip.fill.fore_color.rgb = accent
    strip.line.fill.background()

    content_top = top + 0.18
    if title:
        tbox = slide.shapes.add_textbox(Inches(left + 0.24), Inches(content_top), Inches(width - 0.4), Inches(0.42))
        tf = tbox.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = title
        p.font.name = FONT_FAMILY
        p.font.size = Pt(16)
        p.font.bold = True
        p.font.color.rgb = NAVY_DARK
        content_top += 0.44

    if bullets:
        bbox = slide.shapes.add_textbox(Inches(left + 0.24), Inches(content_top), Inches(width - 0.4), Inches(height - (content_top - top) - 0.15))
        tf = bbox.text_frame
        tf.word_wrap = True
        for idx, item in enumerate(bullets):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.space_after = Pt(7)
            if isinstance(item, tuple):
                lead, rest = item
                r1 = p.add_run()
                r1.text = f"• {lead}: "
                r1.font.name = FONT_FAMILY
                r1.font.size = Pt(13)
                r1.font.bold = True
                r1.font.color.rgb = NAVY_DARK

                r2 = p.add_run()
                r2.text = rest
                r2.font.name = FONT_FAMILY
                r2.font.size = Pt(13)
                r2.font.color.rgb = SLATE_TEXT
            else:
                r = p.add_run()
                r.text = f"• {item}"
                r.font.name = FONT_FAMILY
                r.font.size = Pt(13)
                r.font.color.rgb = SLATE_TEXT


def build_presentation(output_path="MediScan_AI_Presentation.pptx"):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # ------------------------------------------------------------------
    # SLIDE 1: TITLE SLIDE
    # ------------------------------------------------------------------
    s1 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s1, NAVY_DARK)

    accent_bar = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.9), Inches(1.8), Inches(1.2), Inches(0.08))
    accent_bar.fill.solid()
    accent_bar.fill.fore_color.rgb = ACCENT_BLUE
    accent_bar.line.fill.background()

    t_box = s1.shapes.add_textbox(Inches(0.9), Inches(2.05), Inches(11.5), Inches(1.5))
    tf = t_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "MediScan AI"
    p.font.name = FONT_FAMILY
    p.font.size = Pt(52)
    p.font.bold = True
    p.font.color.rgb = WHITE

    p2 = tf.add_paragraph()
    p2.text = "Intelligent Medicine Label, Medical Report & Disease Analysis Platform"
    p2.font.name = FONT_FAMILY
    p2.font.size = Pt(24)
    p2.font.color.rgb = ACCENT_BLUE
    p2.space_before = Pt(8)

    sub = s1.shapes.add_textbox(Inches(0.9), Inches(4.2), Inches(10.5), Inches(1.0))
    stf = sub.text_frame
    stf.word_wrap = True
    sp = stf.paragraphs[0]
    sp.text = "Powered by Tesseract LSTM OCR, Google Gemini Multimodal AI & Authoritative Clinical Monograph Verification"
    sp.font.name = FONT_FAMILY
    sp.font.size = Pt(16)
    sp.font.color.rgb = RGBColor(203, 213, 225)

    pill = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.9), Inches(5.6), Inches(4.2), Inches(0.55))
    pill.adjustments[0] = 0.5
    pill.fill.solid()
    pill.fill.fore_color.rgb = RGBColor(30, 41, 59)
    pill.line.color.rgb = ACCENT_VIOLET
    ptf = pill.text_frame
    pp = ptf.paragraphs[0]
    pp.alignment = PP_ALIGN.CENTER
    pp.text = "React 19  •  Node.js/Express  •  MongoDB  •  Gemini AI"
    pp.font.name = FONT_FAMILY
    pp.font.size = Pt(12)
    pp.font.bold = True
    pp.font.color.rgb = WHITE

    # ------------------------------------------------------------------
    # SLIDE 2: CHALLENGES
    # ------------------------------------------------------------------
    s2 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s2, BG_LIGHT)
    add_header(s2, "Challenges", "Key healthcare & technical problems addressed by MediScan AI", 2)

    add_card(s2, 0.7, 1.6, 5.8, 2.45, "Illegible & Complex Medicine Packaging", [
        ("Tiny & Skewed Labels", "Small print, curved strips, and rotated packaging reduce manual readability."),
        ("Medical Jargon", "Patients struggle to interpret active ingredients, dosages, and contraindications.")
    ], ACCENT_BLUE)

    add_card(s2, 6.8, 1.6, 5.8, 2.45, "Unstructured Lab Reports", [
        ("Varied Formats", "Reports arrive as multi-page PDFs or low-contrast camera images."),
        ("Missed Critical Alerts", "Abnormal lab values and urgent findings are easily overlooked by non-experts.")
    ], ACCENT_VIOLET)

    add_card(s2, 0.7, 4.3, 5.8, 2.45, "Language & Accessibility Barriers", [
        ("English-Only Content", "Clinical terms are rarely accessible in regional languages like Hindi or Gujarati."),
        ("Age-Specific Context", "Dosage and disease guidance often lacks patient age-group context.")
    ], ACCENT_TEAL)

    add_card(s2, 6.8, 4.3, 5.8, 2.45, "AI Reliability & Data Privacy", [
        ("Hallucination Risk", "Pure LLM outputs can fabricate drug details or fail during API spikes."),
        ("Sensitive Health Data", "Uploaded prescriptions and reports require strict authentication and access control.")
    ], ACCENT_BLUE)

    # ------------------------------------------------------------------
    # SLIDE 3: PROJECT OBJECTIVES
    # ------------------------------------------------------------------
    s3 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s3, BG_LIGHT)
    add_header(s3, "Project Objectives", "Core goals driving the design and implementation of MediScan AI", 3)

    add_card(s3, 0.7, 1.6, 11.9, 5.15, "Primary Engineering & Clinical Objectives", [
        ("Automated Medicine Identification", "Extract text from medicine label images using preprocessed OCR and verify active ingredients, mechanisms of action, clinical uses, side effects, and warnings."),
        ("Intelligent Report Summarization", "Parse PDF and image-based medical reports into structured patient-friendly summaries, lab tables, highlighted insights, and critical alerts."),
        ("Multilingual Clinical Accessibility", "Deliver disease search and medicine translations in English, Hindi (Devanagari), and Gujarati with age-group awareness."),
        ("Hybrid Verification & Offline Resilience", "Pair Generative AI with an Authoritative Clinical Drug Verification Engine (monographs + regex entity extraction) and offline JSON fallbacks."),
        ("Secure History & Admin Oversight", "Persist scan, report, and disease histories in MongoDB with JWT + Google OAuth security and an Admin Document Viewer.")
    ], ACCENT_BLUE)

    # ------------------------------------------------------------------
    # SLIDE 4: TECHNOLOGY STACK
    # ------------------------------------------------------------------
    s4 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s4, BG_LIGHT)
    add_header(s4, "Technology Stack", "Full-stack monorepo architecture powering frontend, backend, AI & storage", 4)

    add_card(s4, 0.7, 1.6, 5.8, 2.45, "Frontend (Client)", [
        ("React 19 + Vite 8", "Fast SPA with lazy-loaded route code splitting."),
        ("React Router DOM v6", "Protected clinical routes & public auth flows."),
        ("Lucide React & CSS", "Responsive clinical UI, custom cards & modals.")
    ], ACCENT_BLUE)

    add_card(s4, 6.8, 1.6, 5.8, 2.45, "Backend & Middleware", [
        ("Node.js + Express 4", "RESTful APIs and static production serving."),
        ("Multer & Nodemailer", "10 MB file upload validation & password-reset emails."),
        ("Vercel Serverless", "Configured via vercel.json for cloud deployment.")
    ], ACCENT_VIOLET)

    add_card(s4, 0.7, 4.3, 5.8, 2.45, "AI, OCR & Document Processing", [
        ("Google Gemini (@google/genai)", "Multimodal LLM (gemini-3.8-flash + fallback chain)."),
        ("Tesseract.js v5.1.0", "Local LSTM OCR engine using eng.traineddata."),
        ("Sharp & pdf-parse", "Image enhancement pipeline & PDF text extraction.")
    ], ACCENT_TEAL)

    add_card(s4, 6.8, 4.3, 5.8, 2.45, "Database & Security", [
        ("MongoDB / Atlas + Mongoose 9", "Models for User, Scan, Report & Disease histories."),
        ("JWT & bcryptjs", "Stateless token auth & salted password hashing."),
        ("Google OAuth2", "Verified Google Sign-In via google-auth-library.")
    ], ACCENT_BLUE)

    # ------------------------------------------------------------------
    # SLIDE 5: SYSTEM ARCHITECTURE
    # ------------------------------------------------------------------
    s5 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s5, BG_LIGHT)
    add_header(s5, "System Architecture", "End-to-end 3-tier request, preprocessing, AI inference, and verification pipeline", 5)

    # 4 horizontal pipeline stages
    stages = [
        ("1. Client Layer", "React 19 + Vite", [
            "Upload Medicine Image / Lab PDF",
            "Disease Search & Language Toggle",
            "JWT Auth & History Cache"
        ], ACCENT_BLUE),
        ("2. API & Security", "Express + Middleware", [
            "JWT Protect & Admin Guards",
            "Multer 10MB File Validation",
            "Private /uploads/:filename"
        ], ACCENT_VIOLET),
        ("3. Extraction & AI", "OCR + Gemini + Monographs", [
            "Sharp Preprocessing + Tesseract",
            "pdf-parse for PDF Reports",
            "Gemini LLM + Drug Verification"
        ], ACCENT_TEAL),
        ("4. Data Persistence", "MongoDB + Storage", [
            "ScanHistory & ReportHistory",
            "Disease & Search Histories",
            "Confidence & Audit Metadata"
        ], ACCENT_BLUE)
    ]

    x_start = 0.7
    box_w = 2.75
    gap = 0.31
    for i, (st_title, st_sub, st_items, st_col) in enumerate(stages):
        x = x_start + i * (box_w + gap)
        add_card(s5, x, 1.65, box_w, 3.1, f"{st_title}\n({st_sub})", st_items, st_col)
        if i < len(stages) - 1:
            arr = s5.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x + box_w + 0.05), Inches(3.05), Inches(0.21), Inches(0.28))
            arr.fill.solid()
            arr.fill.fore_color.rgb = ACCENT_BLUE
            arr.line.fill.background()

    add_card(s5, 0.7, 5.0, 11.9, 1.75, "Key Architectural Highlights", [
        ("Process-Isolated OCR", "Tesseract runs in a forked child process (max 2 concurrent jobs, 90s timeout) to prevent blocking the Express event loop."),
        ("Resilient AI Fallback", "Automatic Gemini model fallback chain paired with offline Authoritative Monographs & multilingualDiseases.json.")
    ], ACCENT_VIOLET)

    # ------------------------------------------------------------------
    # SLIDE 6: DEEP LEARNING MODELS USED
    # ------------------------------------------------------------------
    s6 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s6, BG_LIGHT)
    add_header(s6, "Deep Learning Models Used", "Combining LSTM-based OCR with Multimodal Transformer Large Language Models", 6)

    add_card(s6, 0.7, 1.6, 5.8, 5.15, "1. Tesseract.js LSTM Neural Network (OCR)", [
        ("Architecture", "Long Short-Term Memory (LSTM) recurrent neural network trained on eng.traineddata for sequence-based text recognition."),
        ("Sharp Image Preprocessing", "Auto-orient, white-background flattening, 2400px scaling, grayscale, median(3) denoising, contrast normalization & sharpening."),
        ("Multi-Pass Rotation Scoring", "Evaluates original, enhanced, and 90°/180°/270° rotated passes, scoring alphanumeric density & confidence."),
        ("Early-Exit Optimization", "Stops rotation search early when confidence >= 85% and dosage units (mg/mcg/ml) are detected.")
    ], ACCENT_TEAL)

    add_card(s6, 6.8, 1.6, 5.8, 5.15, "2. Google Gemini Multimodal LLM (Transformer)", [
        ("Architecture", "Transformer-based multimodal deep learning model accessed via @google/genai SDK."),
        ("Model Cascade", "Primary: gemini-3.8-flash with automatic fallback to gemini-2.5-flash, gemini-2.0-flash, and gemini-1.5-flash on 503/429 spikes."),
        ("Multimodal Medicine Analysis", "Combines raw OCR text + label image to extract active ingredients, mechanisms, warnings, and side effects."),
        ("Clinical NLP & Translation", "Structures lab reports into JSON, enforces disease-medicine rules, and translates into Hindi & Gujarati.")
    ], ACCENT_VIOLET)

    # ------------------------------------------------------------------
    # SLIDE 7: KEY FEATURES
    # ------------------------------------------------------------------
    s7 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s7, BG_LIGHT)
    add_header(s7, "Key Features", "Comprehensive clinical assistance modules built into MediScan AI", 7)

    add_card(s7, 0.7, 1.6, 5.8, 2.45, "Medicine Label Scanner", [
        ("Full Monograph Breakdown", "Generic name, active ingredients, combination rationale & mechanisms."),
        ("Safety Guidance", "Common vs. serious side effects, warnings, precautions, storage & missed dose.")
    ], ACCENT_BLUE)

    add_card(s7, 6.8, 1.6, 5.8, 2.45, "Medical Report Analyzer", [
        ("PDF & Image Support", "Extracts patient/doctor info, lab values, key findings & critical alerts."),
        ("Multi-Metric Confidence", "Tracks report, OCR, classification, and analysis confidence scores.")
    ], ACCENT_VIOLET)

    add_card(s7, 0.7, 4.3, 5.8, 2.45, "Multilingual Disease Search", [
        ("3 Supported Languages", "Instant output & translation in English, Hindi, and Gujarati."),
        ("Age-Aware Guidance", "Clinically constrained medicine suggestions tailored to patient age group.")
    ], ACCENT_TEAL)

    add_card(s7, 6.8, 4.3, 5.8, 2.45, "Dashboard, History & Admin Portal", [
        ("Persistent User History", "Cached ScanHistory, ReportHistory & DiseaseHistory with quick stats."),
        ("Admin Document Viewer", "Zoomable image/PDF blob preview with raw OCR text fallback.")
    ], ACCENT_BLUE)

    # ------------------------------------------------------------------
    # SLIDE 8: SOFTWARE REQUIREMENTS
    # ------------------------------------------------------------------
    s8 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s8, BG_LIGHT)
    add_header(s8, "Software Requirements", "Runtime environments, frameworks, libraries, and external services", 8)

    add_card(s8, 0.7, 1.6, 5.8, 5.15, "Core Environment & Frontend", [
        ("Operating System", "Windows 10/11, macOS, or Linux (Ubuntu 20.04+)."),
        ("Runtime", "Node.js v18+ LTS & npm (Workspaces Monorepo)."),
        ("Frontend Stack", "React 19.2, Vite 8.1, React Router DOM 6.24, Lucide React."),
        ("Code Quality", "Oxlint 1.71 for fast frontend linting."),
        ("Web Browser", "Modern Chrome, Edge, Firefox, or Safari.")
    ], ACCENT_BLUE)

    add_card(s8, 6.8, 1.6, 5.8, 5.15, "Backend, Database & Cloud APIs", [
        ("Backend Framework", "Express 4.19, Multer 1.4.5, CORS, Dotenv, Nodemailer 9."),
        ("AI & OCR Packages", "@google/genai 2.10, tesseract.js 5.1, sharp 0.35, pdf-parse 1.1."),
        ("Database", "MongoDB Community Server or MongoDB Atlas (Mongoose 9.7)."),
        ("Authentication", "jsonwebtoken 9.0, bcryptjs 2.4, google-auth-library."),
        ("External Keys", "Google Gemini API Key, Google OAuth Client ID, SMTP server.")
    ], ACCENT_VIOLET)

    # ------------------------------------------------------------------
    # SLIDE 9: HARDWARE REQUIREMENTS
    # ------------------------------------------------------------------
    s9 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s9, BG_LIGHT)
    add_header(s9, "Hardware Requirements", "Minimum development and recommended production specifications", 9)

    add_card(s9, 0.7, 1.6, 5.8, 5.15, "Minimum Specifications (Dev / Local)", [
        ("Processor", "Dual-Core CPU (Intel Core i3 / AMD Ryzen 3 or equivalent)."),
        ("Memory (RAM)", "4 GB minimum (for Node.js server & Vite dev server)."),
        ("Storage", "2 GB free disk space (dependencies, eng.traineddata & uploads)."),
        ("Network", "Broadband internet for Gemini API & MongoDB Atlas connectivity.")
    ], ACCENT_TEAL)

    add_card(s9, 6.8, 1.6, 5.8, 5.15, "Recommended Specifications (Production)", [
        ("Processor", "Quad-Core CPU (Intel Core i5 / Ryzen 5 or cloud multi-vCPU)."),
        ("Memory (RAM)", "8 GB – 16 GB (smooth concurrent Sharp + Tesseract OCR workers)."),
        ("Storage", "10+ GB SSD for scalable document uploads and logs."),
        ("Client Device", "Any desktop, tablet, or smartphone with camera/file upload support.")
    ], ACCENT_BLUE)

    # ------------------------------------------------------------------
    # SLIDE 10: RESULT & VISUALIZATION
    # ------------------------------------------------------------------
    s10 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s10, BG_LIGHT)
    add_header(s10, "Result & Visualization", "Interactive clinical outputs, confidence metrics, and visual dashboards", 10)

    add_card(s10, 0.7, 1.6, 5.8, 2.45, "Medicine Verification Cards", [
        ("Verified Badge & Score", "Displays Verification Status & Clinical Confidence %."),
        ("Structured Breakdown", "Active ingredient cards, dosage disclaimers & warning alerts.")
    ], ACCENT_BLUE)

    add_card(s10, 6.8, 1.6, 5.8, 2.45, "Report Insights & Critical Alerts", [
        ("Lab Values & Findings", "Clean summary of test parameters with highlighted insights."),
        ("Confidence Breakdown", "Visualizes report, OCR, classification & analysis confidence.")
    ], ACCENT_VIOLET)

    add_card(s10, 0.7, 4.3, 5.8, 2.45, "User Dashboard Analytics", [
        ("Activity Stat Cards", "Real-time counts for Medicine Scans, Reports & Searches."),
        ("Quick-Action Tiles", "One-click navigation to Scanner, Report & Disease modules.")
    ], ACCENT_TEAL)

    add_card(s10, 6.8, 4.3, 5.8, 2.45, "Admin Document Viewer", [
        ("Interactive Preview", "Zoom in/out, reset & PDF/image rendering via secure blobs."),
        ("OCR Text Fallback", "Toggleable raw OCR text view with one-click clipboard copy.")
    ], ACCENT_BLUE)

    # ------------------------------------------------------------------
    # SLIDE 11: CONCLUSION & FUTURE SCOPE
    # ------------------------------------------------------------------
    s11 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s11, BG_LIGHT)
    add_header(s11, "Conclusion & Future Scope", "Project impact summary and upcoming roadmap enhancements", 11)

    add_card(s11, 0.7, 1.6, 5.8, 5.15, "Conclusion", [
        ("Unified Healthcare Assistant", "Successfully integrates Tesseract LSTM OCR, Google Gemini Multimodal AI, and an Authoritative Clinical Verification Engine."),
        ("Accurate & Resilient", "Eliminates generic filler through monograph cross-referencing and seamless offline fallbacks."),
        ("Accessible & Secure", "Empowers patients with Hindi/Gujarati support while protecting sensitive medical files with JWT & Google OAuth.")
    ], ACCENT_TEAL)

    add_card(s11, 6.8, 1.6, 5.8, 5.15, "Future Scope", [
        ("Drug-to-Drug Interaction Checker", "Cross-check newly scanned medicines against a user's active medication history."),
        ("Medication & Refill Reminders", "Automated dosage schedules and alerts via email or push notifications."),
        ("Voice Assistant (TTS) & More Languages", "Audio explanations for elderly/visually impaired users plus additional regional languages."),
        ("Mobile App & Edge AI", "React Native/PWA app with live camera bounding-box detection and expanded offline monographs.")
    ], ACCENT_VIOLET)

    prs.save(output_path)
    print(f"Presentation saved successfully to: {output_path}")


if __name__ == "__main__":
    build_presentation()
