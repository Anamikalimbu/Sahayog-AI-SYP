import io
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch


def generate_sitrep_pdf(
    district: Optional[str],
    from_date_str: Optional[str],
    to_date_str: Optional[str],
    incidents_by_crisis: Dict[str, int],
    incidents_by_status: Dict[str, int],
    top_incidents: List[Dict[str, Any]],
    resource_stocks: List[Dict[str, Any]],
    generated_at: Optional[datetime] = None,
) -> bytes:
    """Generate a high-density, professional, single A4 page Situation Report PDF."""
    buffer = io.BytesIO()

    # Usable height: 841.89 - 48 = 793.89 pt; width: 595.28 - 48 = 547.28 pt
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=28,
        rightMargin=28,
        topMargin=24,
        bottomMargin=24,
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=18,
        textColor=colors.HexColor("#0f172a"),
    )
    meta_style = ParagraphStyle(
        "MetaText",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#475569"),
    )
    section_title_style = ParagraphStyle(
        "SectionTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=11.5,
        textColor=colors.HexColor("#1e293b"),
    )
    table_header_style = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#ffffff"),
    )
    cell_style = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#1e293b"),
    )
    cell_bold_style = ParagraphStyle(
        "TableCellBold",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#0f172a"),
    )
    disclaimer_style = ParagraphStyle(
        "Disclaimer",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=7.0,
        leading=8.5,
        textColor=colors.HexColor("#b45309"),
        alignment=1,  # Center
    )

    story = []

    # 1. Header Banner
    date_gen = generated_at or datetime.now(timezone.utc)
    gen_time_str = date_gen.strftime("%Y-%m-%d %H:%M UTC")
    range_text = f"Filter Period: {from_date_str or 'All Recorded'} to {to_date_str or 'Present'}"
    dist_text = f"District Focus: {district if district and district.lower() != 'all' else 'National / All Districts'}"

    header_table_data = [
        [
            Paragraph("SAHAYOG AI — CRISIS SITUATION REPORT (SITREP)", title_style),
            Paragraph(f"<b>Generated:</b> {gen_time_str}", meta_style),
        ],
        [
            Paragraph("National & Provincial Disaster Response Operations Intelligence Platform", meta_style),
            Paragraph(f"{range_text} | <b>{dist_text}</b>", meta_style),
        ],
    ]
    header_table = Table(header_table_data, colWidths=[330, 210])
    header_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
        ("TOPPADDING", (0, 0), (-1, -1), 1),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 6))

    # Divider line
    divider = Table([[""]], colWidths=[540], rowHeights=[1.5])
    divider.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#0284c7")),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(divider)
    story.append(Spacer(1, 8))

    # 2. Dual Breakdown: Totals by Crisis Type & Totals by Status
    story.append(Paragraph("1. OPERATIONAL TOTALS BY CRISIS TYPE & INCIDENT STATUS", section_title_style))
    story.append(Spacer(1, 4))

    # Prepare crisis rows
    crisis_rows = [
        [Paragraph("Crisis Type", table_header_style), Paragraph("Total", table_header_style)]
    ]
    for c_type, count in sorted(incidents_by_crisis.items(), key=lambda x: x[1], reverse=True)[:6]:
        crisis_rows.append([
            Paragraph(c_type.capitalize(), cell_style),
            Paragraph(str(count), cell_bold_style),
        ])
    if len(crisis_rows) == 1:
        crisis_rows.append([Paragraph("No incidents recorded", cell_style), Paragraph("0", cell_style)])

    # Prepare status rows
    status_rows = [
        [Paragraph("Status", table_header_style), Paragraph("Count", table_header_style)]
    ]
    for s_name, count in sorted(incidents_by_status.items(), key=lambda x: x[1], reverse=True)[:6]:
        status_rows.append([
            Paragraph(s_name.replace("_", " ").capitalize(), cell_style),
            Paragraph(str(count), cell_bold_style),
        ])
    if len(status_rows) == 1:
        status_rows.append([Paragraph("No active statuses", cell_style), Paragraph("0", cell_style)])

    crisis_table = Table(crisis_rows, colWidths=[180, 80])
    crisis_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#ffffff"), colors.HexColor("#f8fafc")]),
    ]))

    status_table = Table(status_rows, colWidths=[180, 80])
    status_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#ffffff"), colors.HexColor("#f8fafc")]),
    ]))

    summary_grid = Table([[crisis_table, status_table]], colWidths=[265, 275])
    summary_grid.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(summary_grid)
    story.append(Spacer(1, 10))

    # 3. Top 5 Priority Incidents with Scores
    story.append(Paragraph("2. TOP 5 HIGHEST PRIORITY INCIDENTS (MULTI-FACTOR AI SCORED)", section_title_style))
    story.append(Spacer(1, 4))

    top_header = [
        Paragraph("Public ID", table_header_style),
        Paragraph("Title & Location", table_header_style),
        Paragraph("Crisis Type", table_header_style),
        Paragraph("District", table_header_style),
        Paragraph("Priority Score", table_header_style),
        Paragraph("Status", table_header_style),
    ]
    top_rows = [top_header]

    for inc in top_incidents[:5]:
        score_val = inc.get("priority_score", 0)
        label_val = inc.get("priority_label", "medium").upper()
        top_rows.append([
            Paragraph(inc.get("public_id", "N/A"), cell_bold_style),
            Paragraph(f"{inc.get('title', 'Unknown')[:42]} ({inc.get('location_text', '')[:22]})", cell_style),
            Paragraph(inc.get("crisis_type", "other").capitalize(), cell_style),
            Paragraph(inc.get("district", "Sunsari"), cell_style),
            Paragraph(f"<b>{score_val:.1f}</b> ({label_val})", cell_bold_style),
            Paragraph(inc.get("status", "reported").replace("_", " ").capitalize(), cell_style),
        ])

    if len(top_rows) == 1:
        top_rows.append([
            Paragraph("N/A", cell_style),
            Paragraph("No active priority incidents found for the selected period.", cell_style),
            Paragraph("-", cell_style),
            Paragraph("-", cell_style),
            Paragraph("-", cell_style),
            Paragraph("-", cell_style),
        ])

    inc_table = Table(top_rows, colWidths=[55, 205, 65, 75, 75, 65])
    inc_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0369a1")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#ffffff"), colors.HexColor("#f8fafc")]),
    ]))
    story.append(inc_table)
    story.append(Spacer(1, 10))

    # 4. Resource Status Table
    story.append(Paragraph("3. EMERGENCY RESOURCE STAGING & STOCK DEPLOYMENT STATUS", section_title_style))
    story.append(Spacer(1, 4))

    res_header = [
        Paragraph("Resource Category / Item Name", table_header_style),
        Paragraph("Allocated to Tasks", table_header_style),
        Paragraph("Standby Available", table_header_style),
        Paragraph("Total Staged Capacity", table_header_style),
        Paragraph("Utilization %", table_header_style),
    ]
    res_rows = [res_header]

    for r in resource_stocks[:5]:
        alloc = r.get("allocated", 0)
        avail = r.get("available", 0)
        total = r.get("total_stock", 0)
        util = r.get("utilization_percent", 0.0)
        name = r.get("name", r.get("category", "General Supplies"))
        res_rows.append([
            Paragraph(name[:40], cell_style),
            Paragraph(str(alloc), cell_style),
            Paragraph(f"<b>{avail}</b>", cell_bold_style),
            Paragraph(str(total), cell_style),
            Paragraph(f"{util:.1f}%", cell_bold_style),
        ])

    if len(res_rows) == 1:
        res_rows.append([
            Paragraph("No resources staged", cell_style),
            Paragraph("0", cell_style),
            Paragraph("0", cell_style),
            Paragraph("0", cell_style),
            Paragraph("0.0%", cell_style),
        ])

    res_table = Table(res_rows, colWidths=[200, 85, 85, 95, 75])
    res_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#475569")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#ffffff"), colors.HexColor("#f8fafc")]),
    ]))
    story.append(res_table)
    story.append(Spacer(1, 10))

    # 5. Mandatory Human-in-the-Loop Verification Disclaimer Banner
    disclaimer_box = Table([
        [
            Paragraph(
                "<b>MANDATORY OFFICIAL VERIFICATION NOTICE:</b> This situation report is generated by Sahayog AI "
                "for coordination intelligence. All priority recommendations, casualty counts, and dispatch directives "
                "<b>must be verified by an authorized emergency coordinator</b> before field deployment. "
                "Emergency Services: Nepal Police (100) | Fire Brigade (101) | Ambulance (102).",
                disclaimer_style,
            )
        ]
    ], colWidths=[540])
    disclaimer_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fef3c7")),
        ("BOX", (0, 0), (-1, -1), 1, colors.HexColor("#f59e0b")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(disclaimer_box)

    doc.build(story)
    return buffer.getvalue()
