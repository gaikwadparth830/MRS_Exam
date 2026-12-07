using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;
using mrsexam_backend.Models;

namespace mrsexam_backend.Services
{
    /// <summary>
    /// Sambhashan form entry (BR-020–BR-030): default session, resgen_sambhashan lock,
    /// form-centre validation, SrNo = max+3, insert-between, batch insert.
    /// </summary>
    public sealed class SambhashanCandidateService
    {
        private readonly MrsexamContext _db;
        private readonly SessionService _sessions;
        private readonly CentreResolver _centres;
        private readonly PermissionService _permissions;

        public SambhashanCandidateService(MrsexamContext db, SessionService sessions, CentreResolver centres, PermissionService permissions)
        {
            _db = db;
            _sessions = sessions;
            _centres = centres;
            _permissions = permissions;
        }

        public async Task<IReadOnlyList<FormSambhashan>> ListAsync(string? formCentre, string? direction, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var query = _db.FormSambhashans.AsNoTracking()
                .Where(f => f.SessionNo == session.SessionNo);

            var centreFilter = await _permissions.GetCentreFilterAsync(_permissions.GetCurrentUserId(), cancellationToken);
            if (centreFilter is not null)
            {
                if (centreFilter.Count == 0)
                    return Array.Empty<FormSambhashan>();
                var allowed = centreFilter.ToList();
                query = query.Where(f => f.FormCentre != null && allowed.Contains(f.FormCentre));
            }

            if (!string.IsNullOrWhiteSpace(formCentre))
            {
                await _permissions.EnsureFormCentreAllowedAsync(formCentre, cancellationToken);
                query = query.Where(f => f.FormCentre == formCentre.Trim());
            }

            query = string.Equals(direction, "desc", StringComparison.OrdinalIgnoreCase)
                ? query.OrderByDescending(f => f.FormCentre).ThenByDescending(f => f.SrNo)
                : query.OrderBy(f => f.FormCentre).ThenBy(f => f.SrNo);

            return await query.ToListAsync(cancellationToken);
        }

        public async Task<FormSambhashan?> GetAsync(int srno, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var entity = await _db.FormSambhashans.AsNoTracking()
                .FirstOrDefaultAsync(f => f.SrNo == srno && f.SessionNo == session.SessionNo, cancellationToken);            if (entity is null) return null;
            var filter = await _permissions.GetCentreFilterAsync(_permissions.GetCurrentUserId(), cancellationToken);
            if (filter is not null && !filter.Contains(entity.FormCentre ?? string.Empty))
                return null;
            return entity;
        }

        public async Task<int> CountForCentreAsync(string formCentre, CancellationToken cancellationToken)
        {
            await _permissions.EnsureFormCentreAllowedAsync(formCentre, cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);
            return await _db.FormSambhashans.CountAsync(
                f => f.SessionNo == session.SessionNo && f.FormCentre == formCentre.Trim(),
                cancellationToken);
        }

        public async Task<IReadOnlyList<FormSambhashan>> SearchByNameAsync(string name, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var prefix = (name ?? string.Empty).Trim();
            var query = _db.FormSambhashans.AsNoTracking()
                .Where(f => f.SessionNo == session.SessionNo && f.Name != null && f.Name.Contains(prefix));

            var centreFilter = await _permissions.GetCentreFilterAsync(_permissions.GetCurrentUserId(), cancellationToken);
            if (centreFilter is not null)
            {
                if (centreFilter.Count == 0)
                    return Array.Empty<FormSambhashan>();
                var allowed = centreFilter.ToList();
                query = query.Where(f => f.FormCentre != null && allowed.Contains(f.FormCentre));
            }

            return await query
                .OrderBy(f => f.FormCentre).ThenBy(f => f.SrNo)
                .Take(150)
                .ToListAsync(cancellationToken);
        }

        public async Task<IReadOnlyList<FormSambhashan>> SearchByCentreAsync(string centreNo, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var code = (centreNo ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(code)) return Array.Empty<FormSambhashan>();
            var query = _db.FormSambhashans.AsNoTracking()
                .Where(f => f.SessionNo == session.SessionNo
                    && f.FormCentre != null
                    && f.FormCentre == code);

            var centreFilter = await _permissions.GetCentreFilterAsync(_permissions.GetCurrentUserId(), cancellationToken);
            if (centreFilter is not null)
            {
                if (centreFilter.Count == 0)
                    return Array.Empty<FormSambhashan>();
                var allowed = centreFilter.ToList();
                query = query.Where(f => f.FormCentre != null && allowed.Contains(f.FormCentre));
            }

            return await query
                .OrderBy(f => f.FormCentre).ThenBy(f => f.SrNo)
                .Take(150)
                .ToListAsync(cancellationToken);
        }

        public async Task<IReadOnlyList<FormSambhashan>> SearchByRollNoAsync(short rollNo, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var query = _db.FormSambhashans.AsNoTracking()
                .Where(f => f.SessionNo == session.SessionNo && f.RollNo == rollNo);

            var centreFilter = await _permissions.GetCentreFilterAsync(_permissions.GetCurrentUserId(), cancellationToken);
            if (centreFilter is not null)
            {
                if (centreFilter.Count == 0)
                    return Array.Empty<FormSambhashan>();
                var allowed = centreFilter.ToList();
                query = query.Where(f => f.FormCentre != null && allowed.Contains(f.FormCentre));
            }

            return await query
                .OrderBy(f => f.FormCentre).ThenBy(f => f.SrNo)
                .Take(150)
                .ToListAsync(cancellationToken);
        }

        public async Task<FormSambhashan?> SearchByRollAsync(int regionNo, short rollNo, CancellationToken cancellationToken)
        {
            var session = await RequireDefaultSessionAsync(cancellationToken);
            return await _db.FormSambhashans.AsNoTracking()
                .FirstOrDefaultAsync(
                    f => f.SessionNo == session.SessionNo && f.RegionNo == regionNo && f.RollNo == rollNo,
                    cancellationToken);
        }

        public async Task<FormSambhashan> CreateAsync(CandidateWriteRequest request, CancellationToken cancellationToken)
        {
            await _sessions.EnsureWritableSambhashanAsync(cancellationToken);
            await _permissions.EnsureFormCentreAllowedAsync(request.FormCentre, cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var validated = await ValidateWriteAsync(request, requireOpenFormCentre: true, cancellationToken);

            var maxSrNo = await _db.FormSambhashans.MaxAsync(f => (int?)f.SrNo, cancellationToken) ?? 0;
            var entity = new FormSambhashan
            {
                SrNo = maxSrNo + 3,
                Name = validated.Name.Trim(),
                Gender = validated.Gender.Trim().ToUpperInvariant(),
                FormCentre = validated.FormCentre.Trim(),
                ExamCentre = validated.ExamCentre.Trim(),
                RegionNo = validated.RegionNo,
                SessionNo = (short)session.SessionNo,
                UserId = string.IsNullOrWhiteSpace(request.UserId) ? null : request.UserId.Trim().ToUpperInvariant(),
                RollNo = null
            };

            _db.FormSambhashans.Add(entity);
            await _db.SaveChangesAsync(cancellationToken);
            return entity;
        }

        public async Task<FormSambhashan> UpdateAsync(int srno, CandidateWriteRequest request, CancellationToken cancellationToken)
        {
            await _sessions.EnsureWritableSambhashanAsync(cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var entity = await _db.FormSambhashans
                .FirstOrDefaultAsync(f => f.SrNo == srno && f.SessionNo == session.SessionNo, cancellationToken)
                ?? throw new KeyNotFoundException("Candidate not found.");

            await _permissions.EnsureFormCentreAllowedAsync(entity.FormCentre, cancellationToken);
            await _permissions.EnsureFormCentreAllowedAsync(request.FormCentre, cancellationToken);

            var validated = await ValidateWriteAsync(request, requireOpenFormCentre: true, cancellationToken);
            var existingRoll = entity.RollNo;

            entity.Name = validated.Name.Trim();
            entity.Gender = validated.Gender.Trim().ToUpperInvariant();
            entity.FormCentre = validated.FormCentre.Trim();
            entity.ExamCentre = validated.ExamCentre.Trim();
            entity.RegionNo = validated.RegionNo;
            entity.RollNo = existingRoll;
            if (!string.IsNullOrWhiteSpace(request.UserId))
                entity.UserId = request.UserId.Trim().ToUpperInvariant();

            await _db.SaveChangesAsync(cancellationToken);
            return entity;
        }

        public async Task DeleteAsync(int srno, CancellationToken cancellationToken)
        {
            await _sessions.EnsureWritableSambhashanAsync(cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var entity = await _db.FormSambhashans
                .FirstOrDefaultAsync(f => f.SrNo == srno && f.SessionNo == session.SessionNo, cancellationToken)
                ?? throw new KeyNotFoundException("Candidate not found.");

            await _permissions.EnsureFormCentreAllowedAsync(entity.FormCentre, cancellationToken);


            _db.FormSambhashans.Remove(entity);
            await _db.SaveChangesAsync(cancellationToken);
        }

        public async Task<FormSambhashan> InsertBetweenAsync(InsertBetweenRequest request, CancellationToken cancellationToken)
        {
            await _sessions.EnsureWritableSambhashanAsync(cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);
            var previous = await _db.FormSambhashans.AsNoTracking()
                .FirstOrDefaultAsync(f => f.SrNo == request.PreviousSrNo && f.SessionNo == session.SessionNo, cancellationToken)
                ?? throw new KeyNotFoundException("Previous candidate not found.");

            await _permissions.EnsureFormCentreAllowedAsync(previous.FormCentre, cancellationToken);
            await _permissions.EnsureFormCentreAllowedAsync(request.Candidate.FormCentre, cancellationToken);

            var next = await _db.FormSambhashans.AsNoTracking()
                .Where(f => f.SessionNo == session.SessionNo
                    && f.FormCentre == previous.FormCentre
                    && f.SrNo > previous.SrNo)
                .OrderBy(f => f.SrNo)
                .FirstOrDefaultAsync(cancellationToken);

            if (next is not null && next.SrNo == previous.SrNo + 1)
                throw new InvalidOperationException("No gap between serial numbers for insert.");

            var validated = await ValidateWriteAsync(request.Candidate, requireOpenFormCentre: true, cancellationToken);
            if (!string.Equals(validated.FormCentre.Trim(), previous.FormCentre, StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Insert between requires the same form centre.");

            var entity = new FormSambhashan
            {
                SrNo = previous.SrNo + 1,
                Name = validated.Name.Trim(),
                Gender = validated.Gender.Trim().ToUpperInvariant(),
                FormCentre = validated.FormCentre.Trim(),
                ExamCentre = validated.ExamCentre.Trim(),
                RegionNo = validated.RegionNo,
                SessionNo = (short)session.SessionNo,
                UserId = string.IsNullOrWhiteSpace(request.Candidate.UserId)
                    ? null
                    : request.Candidate.UserId.Trim().ToUpperInvariant(),
                RollNo = null
            };

            _db.FormSambhashans.Add(entity);
            await _db.SaveChangesAsync(cancellationToken);
            return entity;
        }

        public async Task<object> BatchInsertAsync(BatchInsertDto request, CancellationToken cancellationToken)
        {
            await _permissions.EnsureBatchInsertAllowedAsync(cancellationToken);
            await _sessions.EnsureWritableSambhashanAsync(cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);

            if (request.EndRollNo < request.StartRollNo)
                throw new InvalidOperationException("End roll number must be greater than or equal to start roll number.");

            var formCentre = await _centres.ResolveAsync(request.CentreCode, cancellationToken)
                ?? throw new InvalidOperationException("Centre does not exist.");

            if (formCentre.IsClosed)
                throw new InvalidOperationException("Form centre is closed.");

            var duplicates = await _db.FormSambhashans.AnyAsync(
                f => f.SessionNo == session.SessionNo
                    && f.RegionNo == request.RegionNo
                    && f.RollNo >= request.StartRollNo
                    && f.RollNo <= request.EndRollNo,
                cancellationToken);

            if (duplicates)
                throw new InvalidOperationException("Duplicate roll numbers found in the specified region.");

            var maxSrNo = await _db.FormSambhashans.MaxAsync(f => (int?)f.SrNo, cancellationToken) ?? 0;
            var nextSrNo = maxSrNo == 0 ? 3 : maxSrNo + 3;
            var entities = new List<FormSambhashan>();

            for (var roll = request.StartRollNo; roll <= request.EndRollNo; roll++)
            {
                string name;
                if (roll == request.StartRollNo)
                    name = string.IsNullOrWhiteSpace(request.StartName) ? "-" : request.StartName.Trim();
                else if (roll == request.EndRollNo)
                    name = string.IsNullOrWhiteSpace(request.EndName) ? "-" : request.EndName.Trim();
                else
                    name = "-";

                entities.Add(new FormSambhashan
                {
                    SrNo = nextSrNo,
                    RollNo = (short)roll,
                    RegionNo = request.RegionNo,
                    SessionNo = (short)session.SessionNo,
                    Name = name,
                    FormCentre = request.CentreCode.Trim(),
                    ExamCentre = request.CentreCode.Trim(),
                    DummyCentreCode = 0,
                    UserId = string.IsNullOrWhiteSpace(request.UserId) ? null : request.UserId.Trim().ToUpperInvariant()
                });

                nextSrNo += 3;
            }

            await _db.FormSambhashans.AddRangeAsync(entities, cancellationToken);
            await _db.SaveChangesAsync(cancellationToken);
            return new { inserted = entities.Count };
        }

        public async Task<IReadOnlyList<object>> ListDashNamesAsync(string? formCentre, CancellationToken cancellationToken)
        {
            await _permissions.EnsureBatchInsertAllowedAsync(cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);

            var query = _db.FormSambhashans.AsNoTracking()
                .Where(f => f.SessionNo == session.SessionNo
                    && f.Name != null
                    && f.Name == "-");

            if (!string.IsNullOrWhiteSpace(formCentre))
            {
                var code = formCentre.Trim();
                query = query.Where(f => f.FormCentre == code);
            }

            var rows = await query
                .OrderBy(f => f.FormCentre)
                .ThenBy(f => f.RollNo)
                .ThenBy(f => f.SrNo)
                .Select(f => new
                {
                    f.SrNo,
                    f.RollNo,
                    f.RegionNo,
                    f.Name,
                    f.FormCentre,
                    f.ExamCentre,
                    f.Result
                })
                .ToListAsync(cancellationToken);

            return rows.Cast<object>().ToList();
        }

        public async Task<object> DeleteDashNamesAsync(DashNameDeleteRequest request, CancellationToken cancellationToken)
        {
            await _permissions.EnsureBatchInsertAllowedAsync(cancellationToken);
            await _sessions.EnsureWritableSambhashanAsync(cancellationToken);
            var session = await RequireDefaultSessionAsync(cancellationToken);

            var srNos = (request.SrNos ?? new List<int>()).Distinct().ToList();
            if (srNos.Count == 0)
                throw new InvalidOperationException("Select at least one record to delete.");

            var rows = await _db.FormSambhashans
                .Where(f => f.SessionNo == session.SessionNo
                    && srNos.Contains(f.SrNo)
                    && f.Name != null
                    && f.Name == "-")
                .ToListAsync(cancellationToken);

            var removable = rows.Where(f => string.IsNullOrWhiteSpace(f.Result)).ToList();
            if (removable.Count == 0)
                throw new InvalidOperationException("No removable dash-name records found (or results already generated).");

            _db.FormSambhashans.RemoveRange(removable);
            await _db.SaveChangesAsync(cancellationToken);
            return new { deleted = removable.Count, skipped = rows.Count - removable.Count };
        }

        private async Task<(string Name, string Gender, string FormCentre, string ExamCentre, int? RegionNo)> ValidateWriteAsync(
            CandidateWriteRequest request,
            bool requireOpenFormCentre,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
                throw new InvalidOperationException("Name is required.");

            var gender = (request.Gender ?? string.Empty).Trim().ToUpperInvariant();
            if (gender is not ("M" or "F"))
                throw new InvalidOperationException("Gender must be M or F.");

            if (string.IsNullOrWhiteSpace(request.FormCentre))
                throw new InvalidOperationException("Form centre is required.");

            if (string.IsNullOrWhiteSpace(request.ExamCentre))
                throw new InvalidOperationException("Exam centre is required.");

            var formCentre = await _centres.ResolveAsync(request.FormCentre, cancellationToken)
                ?? throw new InvalidOperationException("Form centre does not exist.");

            if (requireOpenFormCentre && formCentre.IsClosed)
                throw new InvalidOperationException("Form centre is closed.");

            // Exam centre must exist; closed status is not checked (BR-024).
            var examCentre = await _centres.ResolveAsync(request.ExamCentre, cancellationToken)
                ?? throw new InvalidOperationException("Exam centre does not exist.");

            return (request.Name, gender, formCentre.CentreNo, examCentre.CentreNo, formCentre.RegionNo);
        }

        private async Task<Session> RequireDefaultSessionAsync(CancellationToken cancellationToken)
        {
            return await _sessions.GetDefaultSessionAsync(cancellationToken)
                ?? throw new InvalidOperationException("Session not selected.");
        }
    }
}
