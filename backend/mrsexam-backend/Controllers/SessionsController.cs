using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Models;
using mrsexam_backend.Services;

namespace mrsexam_backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public sealed class SessionsController : ControllerBase
    {
        private readonly MrsexamContext _db;
        private readonly SessionService _sessions;
        private readonly SessionUnicodeMigrationService _unicodeMigration;

        public SessionsController(
            MrsexamContext db,
            SessionService sessions,
            SessionUnicodeMigrationService unicodeMigration)
        {
            _db = db;
            _sessions = sessions;
            _unicodeMigration = unicodeMigration;
        }

        // GET: api/sessions/unicode-convert/preview
        [HttpGet("unicode-convert/preview")]
        public async Task<IActionResult> PreviewUnicodeConvert(CancellationToken cancellationToken)
        {
            return Ok(await _unicodeMigration.PreviewAsync(cancellationToken));
        }

        // POST: api/sessions/unicode-convert/apply
        [HttpPost("unicode-convert/apply")]
        public async Task<IActionResult> ApplyUnicodeConvert(CancellationToken cancellationToken)
        {
            var result = await _unicodeMigration.ApplyAsync(cancellationToken);
            if (result.Errors.Count > 0 && result.SessionsUpdated == 0)
                return BadRequest(result);
            return Ok(result);
        }

        // GET: api/sessions
        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        {
            var list = await _db.Sessions.AsNoTracking().ToListAsync(cancellationToken);
            return Ok(list);
        }

        // GET: api/sessions/current
        [HttpGet("current")]
        public async Task<IActionResult> GetCurrent(CancellationToken cancellationToken)
        {
            var current = await _sessions.GetCurrentAsync(cancellationToken);
            if (current is null) return NotFound(new { message = "Session not selected." });
            return Ok(current);
        }

        // PUT: api/sessions/current
        [HttpPut("current")]
        public async Task<IActionResult> SetCurrent([FromBody] SetCurrentSessionRequest request, CancellationToken cancellationToken)
        {
            var sessions = await _db.Sessions.ToListAsync(cancellationToken);
            var target = sessions.FirstOrDefault(s => s.SessionNo == request.SessionNo);
            if (target is null) return NotFound();

            foreach (var session in sessions)
                session.Defa = session.SessionNo == request.SessionNo ? "Y" : "N";

            await _db.SaveChangesAsync(cancellationToken);
            return NoContent();
        }

        // GET: api/sessions/paged?pageNumber=1&pageSize=50
        [HttpGet("paged")]
        public async Task<IActionResult> GetPaged(
            [FromQuery] int pageNumber = 1, 
            [FromQuery] int pageSize = 50,
            CancellationToken cancellationToken = default)
        {
            if (pageNumber < 1) pageNumber = 1;
            if (pageSize < 1) pageSize = 50;
            if (pageSize > 1000) pageSize = 1000;

            var totalCount = await _db.Sessions.CountAsync(cancellationToken);
            var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);

            var items = await _db.Sessions
                .AsNoTracking()
                .OrderBy(s => s.SessionNo)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);

            var response = new
            {
                data = items,
                pageNumber,
                pageSize,
                totalCount,
                totalPages,
                hasNextPage = pageNumber < totalPages,
                hasPreviousPage = pageNumber > 1
            };

            return Ok(response);
        }

        // GET: api/sessions/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> Get(int id, CancellationToken cancellationToken)
        {
            var item = await _db.Sessions.AsNoTracking().FirstOrDefaultAsync(c => c.SessionNo == id, cancellationToken);
            if (item is null) return NotFound();
            return Ok(item);
        }

        // POST: api/sessions
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] Session model, CancellationToken cancellationToken)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            NormalizeSession(model);

            _db.Sessions.Add(model);
            await _db.SaveChangesAsync(cancellationToken);

            return CreatedAtAction(nameof(Get), new { id = model.SessionNo }, model);
        }

        // PUT: api/sessions/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] Session model, CancellationToken cancellationToken)
        {
            if (id != model.SessionNo) return BadRequest();
            if (!ModelState.IsValid) return BadRequest(ModelState);
            NormalizeSession(model);

            var exists = await _db.Sessions.AnyAsync(e => e.SessionNo == id, cancellationToken);
            if (!exists) return NotFound();

            _db.Entry(model).State = EntityState.Modified;
            await _db.SaveChangesAsync(cancellationToken);
            return NoContent();
        }

        private static void NormalizeSession(Session model)
        {
            // DB CHECK disallows zero-length strings; blank optional fields must be NULL.
            model.Month = NullIfBlank(model.Month);
            model.CloseFlag = NullIfBlank(model.CloseFlag);
        }

        private static string? NullIfBlank(string? value)
        {
            var trimmed = value?.Trim();
            return string.IsNullOrEmpty(trimmed) ? null : trimmed;
        }

        // POST: api/sessions/setdefaultsession/{id}
        [HttpPost("setdefaultsession/{id}")]
        public async Task<IActionResult> SetDefaultSession(int id, CancellationToken cancellationToken)
        {
            // Load all sessions
            var sessions = await _db.Sessions.ToListAsync(cancellationToken);
            if (sessions == null || sessions.Count == 0)
                return NotFound();

            var target = sessions.FirstOrDefault(s => s.SessionNo == id);
            if (target is null) return NotFound();

            // Update flags
            foreach (var s in sessions)
            {
                s.Defa = s.SessionNo == id ? "Y" : "N";
                _db.Entry(s).State = EntityState.Modified;
            }

            await _db.SaveChangesAsync(cancellationToken);
            return NoContent();
        }

        // DELETE: api/sessions/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var item = await _db.Sessions.FindAsync(new object[] { id }, cancellationToken);
            if (item is null) return NotFound();

            _db.Sessions.Remove(item);
            await _db.SaveChangesAsync(cancellationToken);
            return NoContent();
        }
    }

    public sealed class SetCurrentSessionRequest
    {
        public int SessionNo { get; set; }
    }
}
