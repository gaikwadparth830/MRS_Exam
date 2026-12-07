import json
from pathlib import Path

transcript = Path(r"C:\Users\hemal\.cursor\projects\z-mrsexam\agent-transcripts\10034912-cbf8-4837-be82-7946468e670d\10034912-cbf8-4837-be82-7946468e670d.jsonl")
out_dir = Path(r"z:\mrsexam\backend\_restored")
out_dir.mkdir(exist_ok=True)

targets = {
    "ReportService.cs": [],
    "PrathamikReportService.cs": [],
    "PraveshikaReportService.cs": [],
    "SubodhReportService.cs": [],
    "PrabodhReportService.cs": [],
    "SambhashanReportService.cs": [],
    "PraveenReportService.cs": [],
}

with transcript.open(encoding="utf-8") as f:
    for line_no, line in enumerate(f, 1):
        if "ReportService.cs" not in line:
            continue
        try:
            obj = json.loads(line)
        except json.JSONDecodeError:
            continue
        msg = obj.get("message") or {}
        content = msg.get("content")
        if not isinstance(content, list):
            continue
        for part in content:
            if not isinstance(part, dict):
                continue
            if part.get("type") != "tool_use":
                continue
            inp = part.get("input") or {}
            path = str(inp.get("path") or "")
            name = Path(path).name
            if name not in targets:
                continue
            contents = inp.get("contents")
            if isinstance(contents, str) and len(contents) > 500:
                targets[name].append((line_no, contents))

for name, versions in targets.items():
    if not versions:
        print(f"MISSING {name}")
        continue
    line_no, contents = versions[-1]
    (out_dir / name).write_text(contents, encoding="utf-8")
    print(f"SAVED {name} from line {line_no} bytes={len(contents)} versions={len(versions)}")
