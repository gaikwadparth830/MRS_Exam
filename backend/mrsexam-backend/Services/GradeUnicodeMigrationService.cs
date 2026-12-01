using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;
using mrsexam_backend.Models;

namespace mrsexam_backend.Services
{
    /// <summary>
    /// Convert GRADE master Marathi text from legacy DV-TTYogesh/Aakash encoding to Unicode
    /// (same approach as Centre / District unicode migration).
    /// </summary>
    public sealed class GradeUnicodeMigrationService
    {
        private const int GradeNoMaxLength = 10;
        private const int GradeNameMaxLength = 50;
        private readonly MrsexamContext _db;

        public GradeUnicodeMigrationService(MrsexamContext db) => _db = db;

        public async Task<GradeUnicodeConvertPreviewResponse> PreviewAsync(CancellationToken cancellationToken)
        {
            var grades = await _db.Grades.AsNoTracking()
                .OrderBy(g => g.GradeNo)
                .ToListAsync(cancellationToken);

            var formRefCounts = await CountFormRefsByGradeAsync(cancellationToken);
            var existingNos = grades.Select(g => g.GradeNo).ToHashSet(StringComparer.Ordinal);
            var targetOwners = new Dictionary<string, string>(StringComparer.Ordinal);

            var items = new List<GradeUnicodeConvertPreviewItem>(grades.Count);
            foreach (var grade in grades)
            {
                var convertedNo = NormalizeConverted(DvTtAakashConverter.Convert(grade.GradeNo), grade.GradeNo);
                convertedNo = Truncate(convertedNo, GradeNoMaxLength) ?? convertedNo;
                var convertedName = ConvertOptional(grade.GradeName, GradeNameMaxLength);
                var convertedCert = ConvertOptional(grade.GradeNameCert, GradeNameMaxLength);

                var gradeNoChanges = !string.Equals(grade.GradeNo, convertedNo, StringComparison.Ordinal);
                var willChange = gradeNoChanges
                    || !string.Equals(grade.GradeName, convertedName, StringComparison.Ordinal)
                    || !string.Equals(grade.GradeNameCert, convertedCert, StringComparison.Ordinal);

                string? conflict = null;
                if (gradeNoChanges)
                {
                    if (string.IsNullOrWhiteSpace(convertedNo))
                    {
                        conflict = "Converted Grade No is empty.";
                    }
                    else if (existingNos.Contains(convertedNo)
                             && !string.Equals(convertedNo, grade.GradeNo, StringComparison.Ordinal))
                    {
                        conflict = $"Converted Grade No '{convertedNo}' already exists.";
                    }
                    else if (targetOwners.TryGetValue(convertedNo, out var other)
                             && !string.Equals(other, grade.GradeNo, StringComparison.Ordinal))
                    {
                        conflict = $"Converted Grade No '{convertedNo}' collides with '{other}'.";
                    }
                    else
                    {
                        targetOwners[convertedNo] = grade.GradeNo;
                    }
                }

                formRefCounts.TryGetValue(grade.GradeNo, out var formRefs);

                items.Add(new GradeUnicodeConvertPreviewItem
                {
                    OriginalGradeNo = grade.GradeNo,
                    ConvertedGradeNo = convertedNo,
                    OriginalGradeName = grade.GradeName,
                    ConvertedGradeName = convertedName,
                    OriginalGradeNameCert = grade.GradeNameCert,
                    ConvertedGradeNameCert = convertedCert,
                    FormRefCount = formRefs,
                    WillChange = willChange,
                    GradeNoChanges = gradeNoChanges,
                    Conflict = conflict,
                });
            }

            return new GradeUnicodeConvertPreviewResponse
            {
                TotalGrades = items.Count,
                ConvertibleCount = items.Count(i => i.WillChange && i.Conflict is null),
                UnchangedCount = items.Count(i => !i.WillChange),
                ConflictCount = items.Count(i => i.Conflict is not null),
                Items = items,
            };
        }

        public async Task<GradeUnicodeConvertApplyResponse> ApplyAsync(CancellationToken cancellationToken)
        {
            var preview = await PreviewAsync(cancellationToken);
            var toApply = preview.Items.Where(i => i.WillChange && i.Conflict is null).ToList();
            var skipped = preview.Items
                .Where(i => i.Conflict is not null)
                .Select(i => $"{i.OriginalGradeNo}: {i.Conflict}")
                .ToList();

            var errors = new List<string>();
            var gradesUpdated = 0;
            var gradeNosRenamed = 0;
            var formRefsUpdated = 0;

            var strategy = _db.Database.CreateExecutionStrategy();
            try
            {
                await strategy.ExecuteAsync(async () =>
                {
                    await using var transaction = await _db.Database.BeginTransactionAsync(cancellationToken);
                    foreach (var item in toApply)
                    {
                        var oldNo = item.OriginalGradeNo;
                        var newNo = Truncate(item.ConvertedGradeNo, GradeNoMaxLength) ?? item.ConvertedGradeNo;

                        if (item.GradeNoChanges)
                        {
                            var exists = await _db.Grades.AsNoTracking()
                                .AnyAsync(g => g.GradeNo == newNo, cancellationToken);
                            if (exists)
                            {
                                errors.Add($"Skipped '{oldNo}': target '{newNo}' already exists.");
                                continue;
                            }

                            var tracked = await _db.Grades
                                .FirstOrDefaultAsync(g => g.GradeNo == oldNo, cancellationToken);
                            if (tracked is null)
                            {
                                errors.Add($"Skipped '{oldNo}': grade not found.");
                                continue;
                            }

                            var replacement = new Grade
                            {
                                GradeNo = newNo,
                                GradeName = NullIfBlank(Truncate(item.ConvertedGradeName, GradeNameMaxLength)),
                                GradeNameCert = NullIfBlank(Truncate(item.ConvertedGradeNameCert, GradeNameMaxLength)),
                            };
                            _db.Grades.Add(replacement);
                            await _db.SaveChangesAsync(cancellationToken);

                            formRefsUpdated += await UpdateFormGradeRefsAsync(oldNo, newNo, cancellationToken);

                            _db.Grades.Remove(tracked);
                            await _db.SaveChangesAsync(cancellationToken);
                            gradesUpdated++;
                            gradeNosRenamed++;
                        }
                        else
                        {
                            var tracked = await _db.Grades
                                .FirstOrDefaultAsync(g => g.GradeNo == oldNo, cancellationToken);
                            if (tracked is null)
                            {
                                errors.Add($"Skipped '{oldNo}': grade not found.");
                                continue;
                            }

                            tracked.GradeName = NullIfBlank(Truncate(item.ConvertedGradeName, GradeNameMaxLength));
                            tracked.GradeNameCert = NullIfBlank(Truncate(item.ConvertedGradeNameCert, GradeNameMaxLength));
                            await _db.SaveChangesAsync(cancellationToken);
                            gradesUpdated++;
                        }
                    }

                    await transaction.CommitAsync(cancellationToken);
                });
            }
            catch (Exception ex)
            {
                errors.Add(ex.InnerException?.Message ?? ex.Message);
            }

            return new GradeUnicodeConvertApplyResponse
            {
                GradesUpdated = gradesUpdated,
                GradeNosRenamed = gradeNosRenamed,
                FormRefsUpdated = formRefsUpdated,
                SkippedConflicts = skipped,
                Errors = errors,
            };
        }

        private async Task<Dictionary<string, int>> CountFormRefsByGradeAsync(CancellationToken cancellationToken)
        {
            var counts = new Dictionary<string, int>(StringComparer.Ordinal);

            void AddRange(IEnumerable<string?> values)
            {
                foreach (var value in values)
                {
                    if (string.IsNullOrWhiteSpace(value)) continue;
                    counts[value] = counts.TryGetValue(value, out var n) ? n + 1 : 1;
                }
            }

            AddRange(await _db.FormBalbodhinis.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));
            AddRange(await _db.FormPrathamiks.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));
            AddRange(await _db.FormPraveshikas.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));
            AddRange(await _db.FormSubodhs.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));
            AddRange(await _db.FormSambhashans.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));
            AddRange(await _db.FormPrabodhs.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));
            AddRange(await _db.FormPraveens.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));
            AddRange(await _db.FormPandits.AsNoTracking().Select(f => f.Grade).ToListAsync(cancellationToken));

            return counts;
        }

        private async Task<int> UpdateFormGradeRefsAsync(string oldNo, string newNo, CancellationToken cancellationToken)
        {
            var updated = 0;
            updated += await _db.FormBalbodhinis.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            updated += await _db.FormPrathamiks.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            updated += await _db.FormPraveshikas.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            updated += await _db.FormSubodhs.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            updated += await _db.FormSambhashans.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            updated += await _db.FormPrabodhs.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            updated += await _db.FormPraveens.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            updated += await _db.FormPandits.Where(f => f.Grade == oldNo)
                .ExecuteUpdateAsync(s => s.SetProperty(f => f.Grade, newNo), cancellationToken);
            return updated;
        }

        private static string? ConvertOptional(string? value, int maxLength)
        {
            if (string.IsNullOrWhiteSpace(value))
                return null;

            var converted = NormalizeConverted(DvTtAakashConverter.Convert(value), value.Trim());
            return Truncate(converted, maxLength);
        }

        private static string NormalizeConverted(string converted, string fallback)
        {
            var trimmed = (converted ?? string.Empty).Trim();
            return string.IsNullOrEmpty(trimmed) ? fallback.Trim() : trimmed;
        }

        private static string? Truncate(string? value, int maxLength)
        {
            if (string.IsNullOrEmpty(value))
                return value;

            return value.Length <= maxLength ? value : value[..maxLength];
        }

        private static string? NullIfBlank(string? value)
        {
            var trimmed = value?.Trim();
            return string.IsNullOrEmpty(trimmed) ? null : trimmed;
        }
    }
}
