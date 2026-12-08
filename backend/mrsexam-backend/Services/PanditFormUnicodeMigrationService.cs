using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;
using mrsexam_backend.Models;

namespace mrsexam_backend.Services
{
    /// <summary>
    /// One-time convert of FORM_PANDIT DV-TTAakash fields
    /// (NAME, FORM_CENTRE, EXAM_CENTRE, ADD1–3, RESULT) to Unicode.
    /// </summary>
    public sealed class PanditFormUnicodeMigrationService
    {
        private const int NameMaxLength = 60;
        private const int CentreMaxLength = 20;
        private const int AddressMaxLength = 80;
        private const int ResultMaxLength = 20;
        private const int PreviewSampleLimit = 100;

        private readonly MrsexamContext _db;

        public PanditFormUnicodeMigrationService(MrsexamContext db) => _db = db;

        public async Task<PanditFormUnicodeConvertPreviewResponse> PreviewAsync(CancellationToken cancellationToken)
        {
            var rows = await _db.FormPandits.AsNoTracking()
                .Select(f => new { f.RollNo, f.SessionNo, f.Name, f.FormCentre, f.ExamCentre, f.Add1, f.Add2, f.Add3, f.Result })
                .OrderBy(f => f.SessionNo)
                .ThenBy(f => f.RollNo)
                .ToListAsync(cancellationToken);

            var convertible = 0;
            var unchanged = 0;
            var conflicts = 0;
            var samples = new List<PanditFormUnicodeConvertPreviewItem>(PreviewSampleLimit);

            foreach (var row in rows)
            {
                var item = BuildItem(
                    row.RollNo, row.SessionNo, row.Name, row.FormCentre, row.ExamCentre,
                    row.Add1, row.Add2, row.Add3, row.Result);
                if (item.Conflict is not null) conflicts++;
                else if (item.WillChange) convertible++;
                else unchanged++;

                if ((item.WillChange || item.Conflict is not null) && samples.Count < PreviewSampleLimit)
                    samples.Add(item);
            }

            return new PanditFormUnicodeConvertPreviewResponse
            {
                TotalRows = rows.Count,
                ConvertibleCount = convertible,
                UnchangedCount = unchanged,
                ConflictCount = conflicts,
                SampleLimit = PreviewSampleLimit,
                Items = samples,
            };
        }

        public async Task<PanditFormUnicodeConvertApplyResponse> ApplyAsync(CancellationToken cancellationToken)
        {
            var errors = new List<string>();
            var rowsUpdated = 0;
            var namesUpdated = 0;
            var formCentresUpdated = 0;
            var examCentresUpdated = 0;
            var addressesUpdated = 0;
            var resultsUpdated = 0;

            try
            {
                // Prefer ExecuteUpdate: FORM_PANDIT may have duplicate (ROLL_NO, SESSION_NO)
                // which EF change-tracker cannot uniquely track.
                var rows = await _db.FormPandits.AsNoTracking()
                    .Select(f => new { f.RollNo, f.SessionNo, f.Name, f.FormCentre, f.ExamCentre, f.Add1, f.Add2, f.Add3, f.Result })
                    .ToListAsync(cancellationToken);

                var plans = rows
                    .Select(row => BuildItem(
                        row.RollNo, row.SessionNo, row.Name, row.FormCentre, row.ExamCentre,
                        row.Add1, row.Add2, row.Add3, row.Result))
                    .Where(item => item.WillChange)
                    .GroupBy(item => (
                        item.RollNo,
                        item.SessionNo,
                        item.OriginalName,
                        item.OriginalFormCentre,
                        item.OriginalExamCentre,
                        item.OriginalAdd1,
                        item.OriginalAdd2,
                        item.OriginalAdd3,
                        item.OriginalResult))
                    .Select(g => g.First())
                    .ToList();

                foreach (var plan in plans)
                {
                    var affected = await _db.FormPandits
                        .Where(f => f.RollNo == plan.RollNo
                            && f.SessionNo == plan.SessionNo
                            && f.Name == plan.OriginalName
                            && f.FormCentre == plan.OriginalFormCentre
                            && f.ExamCentre == plan.OriginalExamCentre
                            && f.Add1 == plan.OriginalAdd1
                            && f.Add2 == plan.OriginalAdd2
                            && f.Add3 == plan.OriginalAdd3
                            && f.Result == plan.OriginalResult)
                        .ExecuteUpdateAsync(s => s
                            .SetProperty(f => f.Name, plan.ConvertedName)
                            .SetProperty(f => f.FormCentre, plan.ConvertedFormCentre)
                            .SetProperty(f => f.ExamCentre, plan.ConvertedExamCentre)
                            .SetProperty(f => f.Add1, plan.ConvertedAdd1)
                            .SetProperty(f => f.Add2, plan.ConvertedAdd2)
                            .SetProperty(f => f.Add3, plan.ConvertedAdd3)
                            .SetProperty(f => f.Result, plan.ConvertedResult),
                            cancellationToken);

                    if (affected <= 0) continue;

                    rowsUpdated += affected;
                    if (!string.Equals(plan.OriginalName, plan.ConvertedName, StringComparison.Ordinal))
                        namesUpdated += affected;
                    if (!string.Equals(plan.OriginalFormCentre, plan.ConvertedFormCentre, StringComparison.Ordinal))
                        formCentresUpdated += affected;
                    if (!string.Equals(plan.OriginalExamCentre, plan.ConvertedExamCentre, StringComparison.Ordinal))
                        examCentresUpdated += affected;
                    if (!string.Equals(plan.OriginalAdd1, plan.ConvertedAdd1, StringComparison.Ordinal)
                        || !string.Equals(plan.OriginalAdd2, plan.ConvertedAdd2, StringComparison.Ordinal)
                        || !string.Equals(plan.OriginalAdd3, plan.ConvertedAdd3, StringComparison.Ordinal))
                        addressesUpdated += affected;
                    if (!string.Equals(plan.OriginalResult, plan.ConvertedResult, StringComparison.Ordinal))
                        resultsUpdated += affected;
                }
            }
            catch (Exception ex)
            {
                errors.Add(ex.InnerException?.Message ?? ex.Message);
            }

            return new PanditFormUnicodeConvertApplyResponse
            {
                RowsUpdated = rowsUpdated,
                NamesUpdated = namesUpdated,
                FormCentresUpdated = formCentresUpdated,
                ExamCentresUpdated = examCentresUpdated,
                AddressesUpdated = addressesUpdated,
                ResultsUpdated = resultsUpdated,
                SkippedConflicts = 0,
                Errors = errors,
            };
        }

        private static PanditFormUnicodeConvertPreviewItem BuildItem(
            short rollNo,
            short sessionNo,
            string? name,
            string? formCentre,
            string? examCentre,
            string? add1,
            string? add2,
            string? add3,
            string? result)
        {
            var convertedName = ConvertField(name, NameMaxLength);
            var convertedForm = ConvertField(formCentre, CentreMaxLength);
            var convertedExam = ConvertField(examCentre, CentreMaxLength);
            var convertedAdd1 = ConvertField(add1, AddressMaxLength);
            var convertedAdd2 = ConvertField(add2, AddressMaxLength);
            var convertedAdd3 = ConvertField(add3, AddressMaxLength);
            var convertedResult = ConvertField(result, ResultMaxLength);

            var willChange = !string.Equals(name, convertedName, StringComparison.Ordinal)
                || !string.Equals(formCentre, convertedForm, StringComparison.Ordinal)
                || !string.Equals(examCentre, convertedExam, StringComparison.Ordinal)
                || !string.Equals(add1, convertedAdd1, StringComparison.Ordinal)
                || !string.Equals(add2, convertedAdd2, StringComparison.Ordinal)
                || !string.Equals(add3, convertedAdd3, StringComparison.Ordinal)
                || !string.Equals(result, convertedResult, StringComparison.Ordinal);

            return new PanditFormUnicodeConvertPreviewItem
            {
                RollNo = rollNo,
                SessionNo = sessionNo,
                OriginalName = name,
                ConvertedName = convertedName,
                OriginalFormCentre = formCentre,
                ConvertedFormCentre = convertedForm,
                OriginalExamCentre = examCentre,
                ConvertedExamCentre = convertedExam,
                OriginalAdd1 = add1,
                ConvertedAdd1 = convertedAdd1,
                OriginalAdd2 = add2,
                ConvertedAdd2 = convertedAdd2,
                OriginalAdd3 = add3,
                ConvertedAdd3 = convertedAdd3,
                OriginalResult = result,
                ConvertedResult = convertedResult,
                WillChange = willChange,
                Conflict = null,
            };
        }

        private static string? ConvertField(string? value, int maxLength)
        {
            if (string.IsNullOrWhiteSpace(value))
                return NullIfBlank(value);

            var trimmed = value.Trim();
            if (!LooksLikeDvTt(trimmed))
                return trimmed;

            var converted = NormalizeConverted(DvTtAakashConverter.Convert(trimmed), trimmed);
            if (converted.Length > maxLength)
                return Truncate(converted, maxLength);

            return converted;
        }

        private static bool LooksLikeDvTt(string value)
        {
            var hasDevanagari = false;
            var hasDvMarker = false;
            foreach (var ch in value)
            {
                if (ch >= '\u0900' && ch <= '\u097F')
                    hasDevanagari = true;
                else if (ch > 127)
                    hasDvMarker = true;
                else if (ch is '+' or '<' or '>' or '`' or '^' or '_' or '~' or '{' or '}' or '[' or ']' or '\\')
                    hasDvMarker = true;
            }

            if (hasDevanagari && !hasDvMarker)
                return false;

            return hasDvMarker;
        }

        private static string NormalizeConverted(string converted, string fallback)
        {
            var trimmed = (converted ?? string.Empty).Trim();
            return string.IsNullOrEmpty(trimmed) ? fallback.Trim() : trimmed;
        }

        private static string Truncate(string value, int maxLength)
            => value.Length <= maxLength ? value : value[..maxLength];

        private static string? NullIfBlank(string? value)
        {
            var trimmed = value?.Trim();
            return string.IsNullOrEmpty(trimmed) ? null : trimmed;
        }
    }
}
