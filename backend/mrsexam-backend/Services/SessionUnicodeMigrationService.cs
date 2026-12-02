using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;

namespace mrsexam_backend.Services
{
    /// <summary>
    /// One-time convert SESSION.MONTH from legacy DV-TT / English to Unicode Devanagari
    /// (same approach as Centre / Grade unicode migration; no UI).
    /// </summary>
    public sealed class SessionUnicodeMigrationService
    {
        private const int MonthMaxLength = 20;
        private readonly MrsexamContext _db;

        public SessionUnicodeMigrationService(MrsexamContext db) => _db = db;

        public async Task<SessionUnicodeConvertPreviewResponse> PreviewAsync(CancellationToken cancellationToken)
        {
            var sessions = await _db.Sessions.AsNoTracking()
                .OrderBy(s => s.SessionNo)
                .ToListAsync(cancellationToken);

            var items = sessions.Select(session =>
            {
                var converted = ConvertMonth(session.Month);
                return new SessionUnicodeConvertPreviewItem
                {
                    SessionNo = session.SessionNo,
                    OriginalMonth = session.Month,
                    ConvertedMonth = converted,
                    WillChange = !string.Equals(session.Month, converted, StringComparison.Ordinal),
                };
            }).ToList();

            return new SessionUnicodeConvertPreviewResponse
            {
                TotalSessions = items.Count,
                ConvertibleCount = items.Count(i => i.WillChange),
                UnchangedCount = items.Count(i => !i.WillChange),
                Items = items,
            };
        }

        public async Task<SessionUnicodeConvertApplyResponse> ApplyAsync(CancellationToken cancellationToken)
        {
            var preview = await PreviewAsync(cancellationToken);
            var toApply = preview.Items.Where(i => i.WillChange).ToList();
            var errors = new List<string>();
            var updated = 0;

            var strategy = _db.Database.CreateExecutionStrategy();
            try
            {
                await strategy.ExecuteAsync(async () =>
                {
                    await using var transaction = await _db.Database.BeginTransactionAsync(cancellationToken);
                    foreach (var item in toApply)
                    {
                        var tracked = await _db.Sessions
                            .FirstOrDefaultAsync(s => s.SessionNo == item.SessionNo, cancellationToken);
                        if (tracked is null)
                        {
                            errors.Add($"Session {item.SessionNo} not found.");
                            continue;
                        }

                        tracked.Month = Truncate(item.ConvertedMonth, MonthMaxLength);
                        updated++;
                    }

                    await _db.SaveChangesAsync(cancellationToken);
                    await transaction.CommitAsync(cancellationToken);
                });
            }
            catch (Exception ex)
            {
                errors.Add(ex.Message);
                updated = 0;
            }

            return new SessionUnicodeConvertApplyResponse
            {
                SessionsUpdated = updated,
                Errors = errors,
            };
        }

        private static string? ConvertMonth(string? month)
        {
            if (string.IsNullOrWhiteSpace(month))
                return month;

            var normalized = DvTtAakashConverter.NormalizeMonth(month);
            return Truncate(normalized, MonthMaxLength);
        }

        private static string? Truncate(string? value, int maxLength)
        {
            if (value is null)
                return null;
            var trimmed = value.Trim();
            if (trimmed.Length == 0)
                return null;
            return trimmed.Length <= maxLength ? trimmed : trimmed[..maxLength];
        }
    }
}
