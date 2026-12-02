using System.Text;
using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;
using mrsexam_backend.Models;

namespace mrsexam_backend.Services
{
    /// <summary>
    /// Legacy Frm_ExportData / FR-089 — centre address label export (%-separated text).
    /// Centres that appear as FORM_CENTRE on any exam form table for the session.
    /// </summary>
    public sealed class CentreLabelsReportService
    {
        private readonly MrsexamContext _db;
        private readonly SessionService _sessions;

        public CentreLabelsReportService(MrsexamContext db, SessionService sessions)
        {
            _db = db;
            _sessions = sessions;
        }

        public async Task<CentreLabelsReportDto> GetReportAsync(
            int? sessionNo,
            CancellationToken cancellationToken)
        {
            var session = await ResolveSessionAsync(sessionNo, cancellationToken);
            var resolvedSessionNo = (short)session.SessionNo;
            var sessionText = session.SessionNo.ToString();
            var year = sessionText.Length >= 4 ? sessionText[..4] : sessionText;
            var month = DvTtAakashConverter.NormalizeMonth(session.Month) ?? string.Empty;
            var monthYear = string.IsNullOrWhiteSpace(month) ? year : $"{month.Trim()}-{year}";

            var centreNos = await CollectFormCentresAsync(resolvedSessionNo, cancellationToken);
            if (centreNos.Count == 0)
            {
                return BuildDto(session, month, year, monthYear, []);
            }

            // Only centres present in CENTRE master with a name — skip unassigned / orphan form-centre codes
            // (those produced empty black label boxes on print).
            var centres = await _db.Centres.AsNoTracking()
                .Where(c => centreNos.Contains(c.CentreNo)
                    && c.CentreName != null
                    && c.CentreName.Trim() != string.Empty)
                .OrderBy(c => c.CentreNo)
                .ToListAsync(cancellationToken);

            var rows = centres
                .Select(c => BuildRow(c, monthYear))
                .ToList();

            return BuildDto(session, month, year, monthYear, rows);
        }

        public async Task<string> GetPlainTextAsync(int? sessionNo, CancellationToken cancellationToken)
        {
            var report = await GetReportAsync(sessionNo, cancellationToken);
            var sb = new StringBuilder();
            foreach (var row in report.Rows)
            {
                sb.AppendLine(row.Line);
            }
            return sb.ToString();
        }

        private async Task<Session> ResolveSessionAsync(int? sessionNo, CancellationToken cancellationToken)
        {
            if (sessionNo is null or 0)
            {
                return await _sessions.GetDefaultSessionAsync(cancellationToken)
                    ?? throw new InvalidOperationException("Session not selected.");
            }

            var session = await _db.Sessions.AsNoTracking()
                .FirstOrDefaultAsync(s => s.SessionNo == sessionNo.Value, cancellationToken);
            return session ?? throw new InvalidOperationException($"Session {sessionNo.Value} was not found.");
        }

        private async Task<List<string>> CollectFormCentresAsync(short sessionNo, CancellationToken cancellationToken)
        {
            var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            await AddCentresAsync(set,
                _db.FormPandits.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);
            await AddCentresAsync(set,
                _db.FormPraveens.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);
            await AddCentresAsync(set,
                _db.FormPrabodhs.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);
            await AddCentresAsync(set,
                _db.FormSubodhs.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);
            await AddCentresAsync(set,
                _db.FormPraveshikas.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);
            await AddCentresAsync(set,
                _db.FormPrathamiks.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);
            await AddCentresAsync(set,
                _db.FormBalbodhinis.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);
            await AddCentresAsync(set,
                _db.FormSambhashans.AsNoTracking()
                    .Where(f => f.SessionNo == sessionNo && f.FormCentre != null && f.FormCentre != string.Empty)
                    .Select(f => f.FormCentre!),
                cancellationToken);

            return set.OrderBy(c => c, StringComparer.OrdinalIgnoreCase).ToList();
        }

        private static async Task AddCentresAsync(
            HashSet<string> set,
            IQueryable<string> query,
            CancellationToken cancellationToken)
        {
            var values = await query.Distinct().ToListAsync(cancellationToken);
            foreach (var value in values)
            {
                var trimmed = value?.Trim();
                if (!string.IsNullOrWhiteSpace(trimmed))
                    set.Add(trimmed);
            }
        }

        private static CentreLabelsRowDto BuildRow(Center centre, string monthYear)
        {
            return new CentreLabelsRowDto
            {
                CentreNo = centre.CentreNo,
                AddressTo = centre.AddressTo,
                CentreName = centre.CentreName,
                DistrictName = centre.DistrictName,
                Add1 = centre.Add1,
                Add2 = centre.Add2,
                Pincode = centre.Pincode,
                MonthYear = monthYear,
                Line = BuildLine(
                    centre.CentreNo,
                    centre.AddressTo,
                    centre.CentreName,
                    centre.DistrictName,
                    centre.Add1,
                    centre.Add2,
                    centre.Pincode,
                    monthYear),
            };
        }

        private static string BuildLine(
            string? centreNo,
            string? addressTo,
            string? centreName,
            string? districtName,
            string? add1,
            string? add2,
            string? pincode,
            string monthYear)
        {
            static string Clean(string? value) => (value ?? string.Empty).Trim().Replace("%", " ");

            return string.Join("%",
            [
                Clean(centreNo),
                Clean(addressTo),
                Clean(centreName),
                Clean(districtName),
                Clean(add1),
                Clean(add2),
                Clean(pincode),
                Clean(monthYear),
            ]);
        }

        private static CentreLabelsReportDto BuildDto(
            Session session,
            string? month,
            string year,
            string monthYear,
            List<CentreLabelsRowDto> rows)
        {
            return new CentreLabelsReportDto
            {
                Header = new ReportHeaderDto
                {
                    SessionNo = session.SessionNo,
                    Month = month,
                    Year = year,
                    Title = "Centre Labels",
                    TitleMr = "केंद्र लेबल",
                    ExamName = null,
                    RegionName = monthYear,
                    ResultDate = session.ResultDate,
                    RowCount = rows.Count,
                },
                FileName = $"centre-labels-{session.SessionNo}.txt",
                Rows = rows,
            };
        }
    }
}
