using Microsoft.AspNetCore.Mvc;
using mrsexam_backend.Dtos;
using mrsexam_backend.Services;

namespace mrsexam_backend.Controllers
{
    [ApiController]
    [Route("api/sambhashan/candidates")]
    public sealed class SambhashanCandidatesController : ControllerBase
    {
        private readonly SambhashanCandidateService _candidates;

        public SambhashanCandidatesController(SambhashanCandidateService candidates)
        {
            _candidates = candidates;
        }

        [HttpGet]
        public async Task<IActionResult> List([FromQuery] string? formCentre, [FromQuery] string? direction, CancellationToken cancellationToken)
        {
            try
            {
                return Ok(await _candidates.ListAsync(formCentre, direction, cancellationToken));
            }
            catch (InvalidOperationException ex) when (ex.Message.Contains("locked", StringComparison.OrdinalIgnoreCase))
            {
                return Conflict(new { rule = "BR-028", message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("dash-names")]
        public async Task<IActionResult> ListDashNames([FromQuery] string? formCentre, CancellationToken cancellationToken)
        {
            try
            {
                return Ok(await _candidates.ListDashNamesAsync(formCentre, cancellationToken));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost("delete-dash-names")]
        public async Task<IActionResult> DeleteDashNames([FromBody] DashNameDeleteRequest request, CancellationToken cancellationToken)
        {
            try
            {
                return Ok(await _candidates.DeleteDashNamesAsync(request, cancellationToken));
            }
            catch (InvalidOperationException ex) when (ex.Message.Contains("locked", StringComparison.OrdinalIgnoreCase))
            {
                return Conflict(new { rule = "FR-035", message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{srno:int}")]
        public async Task<IActionResult> Get(int srno, CancellationToken cancellationToken)
        {
            var item = await _candidates.GetAsync(srno, cancellationToken);
            return item is null ? NotFound() : Ok(item);
        }

        [HttpGet("count")]
        public async Task<IActionResult> Count([FromQuery] string formCentre, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(formCentre))
                return BadRequest(new { rule = "BR-025", message = "formCentre is required." });

            return Ok(new { count = await _candidates.CountForCentreAsync(formCentre, cancellationToken) });
        }

        [HttpGet("search")]
        public async Task<IActionResult> Search(
            [FromQuery] string? name,
            [FromQuery] string? centreNo,
            [FromQuery] int? regionNo,
            [FromQuery] short? rollNo,
            CancellationToken cancellationToken)
        {
            if (!string.IsNullOrWhiteSpace(name))
                return Ok(await _candidates.SearchByNameAsync(name, cancellationToken));

            if (!string.IsNullOrWhiteSpace(centreNo))
                return Ok(await _candidates.SearchByCentreAsync(centreNo, cancellationToken));

            if (regionNo.HasValue && rollNo.HasValue)
            {
                var item = await _candidates.SearchByRollAsync(regionNo.Value, rollNo.Value, cancellationToken);
                return Ok(item is null ? Array.Empty<mrsexam_backend.Models.FormSambhashan>() : new[] { item });
            }

            if (rollNo.HasValue)
                return Ok(await _candidates.SearchByRollNoAsync(rollNo.Value, cancellationToken));

            return BadRequest(new { message = "Provide name=, centreNo=, or rollNo=." });
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CandidateWriteRequest request, CancellationToken cancellationToken)
        {
            try
            {
                var created = await _candidates.CreateAsync(request, cancellationToken);
                return CreatedAtAction(nameof(Get), new { srno = created.SrNo }, created);
            }
            catch (InvalidOperationException ex) when (ex.Message.Contains("locked", StringComparison.OrdinalIgnoreCase)
                || ex.Message.Contains("Backup", StringComparison.OrdinalIgnoreCase))
            {
                return Conflict(new { rule = "BR-028", message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { rule = "BR-021", message = ex.Message });
            }
        }

        [HttpPut("{srno:int}")]
        public async Task<IActionResult> Update(int srno, [FromBody] CandidateWriteRequest request, CancellationToken cancellationToken)
        {
            try
            {
                return Ok(await _candidates.UpdateAsync(srno, request, cancellationToken));
            }
            catch (KeyNotFoundException)
            {
                return NotFound();
            }
            catch (InvalidOperationException ex) when (ex.Message.Contains("locked", StringComparison.OrdinalIgnoreCase))
            {
                return Conflict(new { rule = "BR-028", message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { rule = "BR-021", message = ex.Message });
            }
        }

        [HttpDelete("{srno:int}")]
        public async Task<IActionResult> Delete(int srno, CancellationToken cancellationToken)
        {
            try
            {
                await _candidates.DeleteAsync(srno, cancellationToken);
                return NoContent();
            }
            catch (KeyNotFoundException)
            {
                return NotFound();
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { rule = "BR-028", message = ex.Message });
            }
        }

        [HttpPost("insert-between")]
        public async Task<IActionResult> InsertBetween([FromBody] InsertBetweenRequest request, CancellationToken cancellationToken)
        {
            try
            {
                var created = await _candidates.InsertBetweenAsync(request, cancellationToken);
                return CreatedAtAction(nameof(Get), new { srno = created.SrNo }, created);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (InvalidOperationException ex) when (ex.Message.Contains("locked", StringComparison.OrdinalIgnoreCase))
            {
                return Conflict(new { rule = "BR-028", message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { rule = "BR-026", message = ex.Message });
            }
        }

        [HttpPost("batch")]
        public async Task<IActionResult> Batch([FromBody] BatchInsertDto request, CancellationToken cancellationToken)
        {
            try
            {
                return Ok(await _candidates.BatchInsertAsync(request, cancellationToken));
            }
            catch (InvalidOperationException ex) when (ex.Message.Contains("locked", StringComparison.OrdinalIgnoreCase))
            {
                return Conflict(new { rule = "BR-028", message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { rule = "BR-027", message = ex.Message });
            }
        }
    }
}
