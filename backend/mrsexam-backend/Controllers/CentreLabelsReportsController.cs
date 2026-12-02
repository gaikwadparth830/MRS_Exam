using System.Text;
using Microsoft.AspNetCore.Mvc;
using mrsexam_backend.Services;

namespace mrsexam_backend.Controllers
{
    /// <summary>Common report: centre address label export (legacy Frm_ExportData / FR-089).</summary>
    [ApiController]
    [Route("api/reports/centre-labels")]
    public sealed class CentreLabelsReportsController : ControllerBase
    {
        private readonly CentreLabelsReportService _reports;

        public CentreLabelsReportsController(CentreLabelsReportService reports) => _reports = reports;

        /// <summary>JSON preview of label lines for the session (default session when omitted).</summary>
        [HttpGet]
        public async Task<IActionResult> Report(
            [FromQuery] int? sessionNo = null,
            CancellationToken cancellationToken = default)
        {
            try
            {
                return Ok(await _reports.GetReportAsync(sessionNo, cancellationToken));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        /// <summary>Legacy myfile.txt layout — text/plain, %-separated fields.</summary>
        [HttpGet("file")]
        public async Task<IActionResult> DownloadFile(
            [FromQuery] int? sessionNo = null,
            CancellationToken cancellationToken = default)
        {
            try
            {
                var report = await _reports.GetReportAsync(sessionNo, cancellationToken);
                var text = string.Join("\n", report.Rows.Select(r => r.Line));
                if (report.Rows.Count > 0) text += "\n";
                var bytes = Encoding.UTF8.GetBytes(text);
                return File(bytes, "text/plain; charset=utf-8", report.FileName);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}
