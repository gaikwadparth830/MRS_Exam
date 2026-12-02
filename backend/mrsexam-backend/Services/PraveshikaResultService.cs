using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using mrsexam_backend.Dtos;
using mrsexam_backend.Models;

namespace mrsexam_backend.Services
{
    public sealed class PraveshikaResultService
    {
        private readonly MrsexamContext _db;
        private readonly SessionService _sessions;
        private readonly PraveshikaOptions _options;

        public PraveshikaResultService(MrsexamContext db, SessionService sessions, IOptions<PraveshikaOptions> options)
        {
            _db = db;
            _sessions = sessions;
            _options = options.Value;
        }

        public async Task<IReadOnlyList<object>> ListAsync(int regionNo, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultAsync(cancellationToken);
            var rows = await _db.FormPraveshikas.AsNoTracking()
                .Where(f => f.SessionNo == session.SessionNo && f.RegionNo == regionNo)
                .OrderBy(f => f.RollNo)
                .Select(f => new
                {
                    f.SrNo,
                    f.RollNo,
                    f.Marks1,
                    f.Marks2,
                    f.TotMarks,
                    f.Grade,
                    f.SpecialRank,
                    f.Result
                })
                .ToListAsync(cancellationToken);

            return rows.Cast<object>().ToList();
        }

        public async Task<object> GenerateAsync(int regionNo, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultAsync(cancellationToken);
            var exam = await _db.Exams.AsNoTracking()
                .FirstOrDefaultAsync(e => e.ExamNo == _options.ResultExamNo, cancellationToken)
                ?? throw new InvalidOperationException("Exam details are missing for Praveshika.");

            var paper1 = await ResolvePaperAsync(1, cancellationToken)
                ?? throw new InvalidOperationException(
                    "Paper 1 details are missing for Praveshika. Add PAPER rows for ExamNo 3 (Paper 1 and 2) in Paper Master.");

            var paper2 = await ResolvePaperAsync(2, cancellationToken)
                ?? throw new InvalidOperationException(
                    "Paper 2 details are missing for Praveshika. Add PAPER rows for ExamNo 3 (Paper 1 and 2) in Paper Master.");

            var region = await _db.Regions.AsNoTracking()
                .FirstOrDefaultAsync(r => r.RegionNo == regionNo, cancellationToken)
                ?? throw new InvalidOperationException("Region not found.");

            object? result = null;
            var strategy = _db.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                await using var tx = await _db.Database.BeginTransactionAsync(cancellationToken);

                var eligible = await _db.FormPraveshikas
                    .Where(f => f.SessionNo == session.SessionNo
                        && f.RegionNo == regionNo
                        && f.Marks1 != null
                        && f.Marks2 != null
                        && f.Result == null)
                    .OrderBy(f => f.RollNo)
                    .ToListAsync(cancellationToken);

                foreach (var row in eligible)
                {
                    row.SpecialRank = null;
                    row.Grade = null;
                    row.Result = null;
                }

                await _db.SaveChangesAsync(cancellationToken);

                var currentMaxRun = await _db.FormPraveshikas
                    .Where(f => f.SessionNo == session.SessionNo)
                    .MaxAsync(f => (int?)f.ResgenRun, cancellationToken);

                var computedRun = currentMaxRun is null or 0 ? 1 : currentMaxRun.Value + 1;
                var storedRun = (short)(computedRun + 1);

                foreach (var row in eligible)
                {
                    ApplyResultRules(row, exam, paper1, paper2);
                    row.ResgenRun = storedRun;
                }

                await _db.SaveChangesAsync(cancellationToken);

                var passing = eligible
                    .Where(r => string.Equals(r.Result, "Pass", StringComparison.OrdinalIgnoreCase))
                    .OrderByDescending(r => r.TotMarks ?? 0)
                    .ToList();

                if (passing.Count > 0)
                {
                    var top = passing[0].TotMarks ?? 0;
                    var englishName = region.RegionNameEng?.Trim() ?? region.RegionName?.Trim() ?? string.Empty;
                    foreach (var row in passing.Where(r => (r.TotMarks ?? 0) == top))
                        row.SpecialRank = $"FIRST IN {englishName}".Trim();
                }

                var trackedSession = await _db.Sessions
                    .FirstOrDefaultAsync(s => s.SessionNo == session.SessionNo, cancellationToken)
                    ?? throw new InvalidOperationException("Session not selected.");
                trackedSession.ResgenPraveshika = "Y";

                await _db.SaveChangesAsync(cancellationToken);
                await tx.CommitAsync(cancellationToken);

                result = new
                {
                    processed = eligible.Count,
                    resgenRun = storedRun,
                    regionNo
                };
            });

            return result!;
        }

        public async Task<object> FindRanksAsync(CancellationToken cancellationToken)
        {
            var session = await RequireDefaultAsync(cancellationToken);
            var passing = await _db.FormPraveshikas
                .Where(f => f.SessionNo == session.SessionNo
                    && f.Result != null
                    && f.Result.ToUpper() == "PASS")
                .OrderByDescending(f => f.TotMarks)
                .ToListAsync(cancellationToken);

            if (passing.Count == 0)
                return new { first = 0, second = 0 };

            var firstTotal = passing[0].TotMarks;
            var firstCount = 0;
            var secondCount = 0;
            int? secondTotal = null;

            foreach (var row in passing)
            {
                if (row.TotMarks == firstTotal)
                {
                    row.SpecialRank = "FIRST";
                    firstCount++;
                    continue;
                }

                secondTotal ??= row.TotMarks;
                if (row.TotMarks == secondTotal)
                {
                    row.SpecialRank = "SECOND";
                    secondCount++;
                    continue;
                }

                break;
            }

            await _db.SaveChangesAsync(cancellationToken);
            return new { first = firstCount, second = secondCount };
        }

        public async Task<object> GetCorrectionAsync(int regionNo, short rollNo, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultAsync(cancellationToken);
            var row = await _db.FormPraveshikas.AsNoTracking()
                .FirstOrDefaultAsync(
                    f => f.SessionNo == session.SessionNo
                        && f.RegionNo == regionNo
                        && f.RollNo == rollNo
                        && f.Result != null,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Candidate with result not found.");

            return new
            {
                row.SrNo,
                row.RollNo,
                row.RegionNo,
                row.Name,
                row.Marks1,
                row.Marks2,
                row.TotMarks,
                row.Grade,
                row.Result,
                row.SpecialRank,
                row.ResgenRun
            };
        }

        public async Task<object> SaveCorrectionAsync(PraveshikaCorrectionSaveRequest request, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultAsync(cancellationToken);
            var row = await _db.FormPraveshikas
                .FirstOrDefaultAsync(
                    f => f.SessionNo == session.SessionNo
                        && f.RegionNo == request.RegionNo
                        && f.RollNo == request.RollNo
                        && f.Result != null,
                    cancellationToken)
                ?? throw new KeyNotFoundException("Candidate with result not found.");

            var paper1 = ValidateCorrectionPaper(request.Paper1, "Paper 1");
            var paper2 = ValidateCorrectionPaper(request.Paper2, "Paper 2");
            var tot = (short)(MarkValue(paper1) + MarkValue(paper2));

            var hadSpecialRank = !string.IsNullOrWhiteSpace(row.SpecialRank);
            row.Marks1 = paper1;
            row.Marks2 = paper2;
            row.TotMarks = tot;

            if (hadSpecialRank)
            {
                var regionRows = await _db.FormPraveshikas
                    .Where(f => f.SessionNo == session.SessionNo && f.RegionNo == request.RegionNo)
                    .ToListAsync(cancellationToken);

                foreach (var item in regionRows)
                {
                    item.Grade = null;
                    item.Result = null;
                    item.ResgenRun = null;
                    item.SpecialRank = null;
                }

                await _db.SaveChangesAsync(cancellationToken);
                return new { clearedRegion = true, message = "Special rank existed. Region results cleared. Regenerate the region." };
            }

            row.Grade = null;
            row.Result = null;
            row.ResgenRun = null;
            row.SpecialRank = string.Empty;
            await _db.SaveChangesAsync(cancellationToken);
            return new { clearedRegion = false, message = "Marks updated. Candidate result cleared." };
        }

        private static string ValidateCorrectionPaper(string? input, string paperLabel)
        {
            var normalized = (input ?? string.Empty).Trim().ToUpperInvariant();
            if (normalized == "A")
                return "A";

            if (int.TryParse(normalized, out var marks) && marks is >= 0 and <= 100)
                return marks.ToString();

            throw new InvalidOperationException($"{paperLabel} must be 0-100 or A.");
        }

        private static int MarkValue(string mark)
        {
            if (string.Equals(mark, "A", StringComparison.OrdinalIgnoreCase))
                return 0;

            return int.TryParse(mark, out var v) ? v : 0;
        }

        private static void ApplyResultRules(FormPraveshika row, Exam exam, Paper paper1, Paper paper2)
        {
            var marks1 = row.Marks1?.Trim() ?? string.Empty;
            var marks2 = row.Marks2?.Trim() ?? string.Empty;

            var isA1 = string.Equals(marks1, "A", StringComparison.OrdinalIgnoreCase);
            var isA2 = string.Equals(marks2, "A", StringComparison.OrdinalIgnoreCase);

            if (isA1 && isA2)
            {
                row.TotMarks = null;
                row.Result = "Fail";
                row.Grade = "A";
                return;
            }

            if (isA1 || isA2)
            {
                row.Result = "Fail";
                row.Grade = "X";
                return;
            }

            var total = row.TotMarks ?? (short)(MarkValue(marks1) + MarkValue(marks2));
            row.TotMarks = total;

            if (total < (exam.MinTotalKhand1 ?? 0))
            {
                row.Result = "Fail";
                row.Grade = "X";
                return;
            }

            if (marks1.Length == 0 || marks2.Length == 0)
            {
                row.Result = "-";
                row.Grade = "-";
                return;
            }

            if (!int.TryParse(marks1, out var p1) || p1 < (paper1.MinMarks ?? 0)
                || !int.TryParse(marks2, out var p2) || p2 < (paper2.MinMarks ?? 0))
            {
                row.Result = "Fail";
                row.Grade = "X";
                return;
            }

            row.Result = "Pass";
            if (total >= (exam.DistMarks ?? int.MaxValue))
                row.Grade = "Vi. Yo.";
            else if (total >= (exam.Class1Marks ?? int.MaxValue))
                row.Grade = "1";
            else if (total >= (exam.Class2Marks ?? int.MaxValue))
                row.Grade = "2";
            else
                row.Grade = "3";
        }

        /// <summary>
        /// Load PAPER for Praveshika: prefer PaperExamNo / ResultExamNo, then legacy fallback ExamNo=4 (OQ-002).
        /// </summary>
        private async Task<Paper?> ResolvePaperAsync(int paperNo, CancellationToken cancellationToken)
        {
            var primaryExamNo = _options.PaperExamNo > 0 ? _options.PaperExamNo : _options.ResultExamNo;
            var paper = await _db.Papers.AsNoTracking()
                .FirstOrDefaultAsync(p => p.ExamNo == primaryExamNo && p.PaperNo == paperNo, cancellationToken);
            if (paper != null)
                return paper;

            var fallbackExamNo = _options.PaperExamFallbackNo;
            if (fallbackExamNo <= 0 || fallbackExamNo == primaryExamNo)
                return null;

            return await _db.Papers.AsNoTracking()
                .FirstOrDefaultAsync(p => p.ExamNo == fallbackExamNo && p.PaperNo == paperNo, cancellationToken);
        }

        private async Task<Session> RequireDefaultAsync(CancellationToken cancellationToken)
        {
            return await _sessions.GetDefaultSessionAsync(cancellationToken)
                ?? throw new InvalidOperationException("Session not selected.");
        }
    }
}