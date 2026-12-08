using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using mrsexam_backend.Dtos;
using mrsexam_backend.Models;

namespace mrsexam_backend.Services;

public sealed class ReportService
{
	private readonly MrsexamContext _db;

	private readonly SessionService _sessions;

	public ReportService(MrsexamContext db, SessionService sessions)
	{
		_db = db;
		_sessions = sessions;
	}

	public async Task<AttendanceReportDto> GetAttendanceAsync(string centreNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		string centreCode = centreNo.Trim();
		if (string.IsNullOrWhiteSpace(centreCode))
		{
			throw new InvalidOperationException("Exam centre is required for attendance sheet.");
		}
		Center centre = await _db.Centres.AsNoTracking().FirstOrDefaultAsync((Center c) => c.CentreNo == centreCode, cancellationToken);
		List<short> rolls = await (from f in _db.FormBalbodhinis.AsNoTracking()
			where (int?)f.SessionNo == (int?)(short)session.SessionNo && f.ExamCentre == centreCode && f.RollNo != (short?)null
			orderby f.RollNo
			select f.RollNo.Value).ToListAsync(cancellationToken);
		List<AttendancePairDto> pairs = new List<AttendancePairDto>();
		for (int i = 0; i < rolls.Count; i += 2)
		{
			pairs.Add(new AttendancePairDto
			{
				RollNo1 = rolls[i],
				RollNo2 = ((i + 1 < rolls.Count) ? new short?(rolls[i + 1]) : ((short?)null))
			});
		}
		AttendanceReportDto obj = new AttendanceReportDto
		{
			Header = BuildHeader(session, "Attendance Sheet", centreCode, centre?.CentreName, null)
		};
		short? maxRollNo;
		if (rolls.Count <= 0)
		{
			maxRollNo = null;
		}
		else
		{
			maxRollNo = rolls[rolls.Count - 1];
		}
		obj.MaxRollNo = maxRollNo;
		obj.Pairs = pairs;
		return obj;
	}

	public async Task<NameListReportDto> GetNameListAsync(string? centreNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		string centreCode = centreNo?.Trim();
		var query = from form in _db.FormBalbodhinis.AsNoTracking()
			where (int?)form.SessionNo == (int?)(short)session.SessionNo
			join centre in _db.Centres.AsNoTracking() on form.ExamCentre equals centre.CentreNo into centreJoin
			from centre in centreJoin.DefaultIfEmpty()
			select new { form, centre };
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			query = query.Where(x => x.form.ExamCentre == centreCode);
		}
		List<NameListRowDto> rows = await (from x in query
			orderby x.form.ExamCentre, x.form.RollNo, x.form.SrNo
			select new NameListRowDto
			{
				RollNo = x.form.RollNo,
				Name = x.form.Name,
				ExamCentre = x.form.ExamCentre,
				CentreName = ((x.centre != null) ? x.centre.CentreName : null),
				DistrictName = ((x.centre != null) ? x.centre.DistrictName : x.form.DistrictName)
			}).ToListAsync(cancellationToken);
		string centreName = null;
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			centreName = await (from c in _db.Centres.AsNoTracking()
				where c.CentreNo == centreCode
				select c.CentreName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, "Name List", centreCode, centreName, null);
		header.RowCount = rows.Count;
		return new NameListReportDto
		{
			Header = header,
			Rows = rows
		};
	}

	public async Task<ResultSheetReportDto> GetResultSheetAsync(string mode, string? centreNo, int? regionNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		string normalizedMode = (string.Equals(mode, "noname", StringComparison.OrdinalIgnoreCase) ? "noname" : "named");
		string centreCode = centreNo?.Trim();
		IQueryable<FormBalbodhini> query = from f in _db.FormBalbodhinis.AsNoTracking()
			where (int?)f.SessionNo == (int?)(short)session.SessionNo && f.RollNo != null
			select f;
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			query = query.Where((FormBalbodhini f) => f.ExamCentre == centreCode);
		}
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormBalbodhini f) => f.RegionNo == regionNo);
		}
		List<ResultSheetRowDto> rows = await (from f in query
			orderby f.RegionNo, f.ExamCentre, f.RollNo
			select new ResultSheetRowDto
			{
				RollNo = f.RollNo,
				Name = ((normalizedMode == "named") ? f.Name : null),
				ExamCentre = f.ExamCentre,
				Marks1 = f.Marks1,
				TotMarks = f.TotMarks,
				Grade = f.Grade,
				Result = f.Result,
				SpecialRank = f.SpecialRank
			}).ToListAsync(cancellationToken);
		await GradeDisplayHelper.ApplyGradeNamesAsync(_db, rows, cancellationToken);
		string regionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionName = await (from r in _db.Regions.AsNoTracking()
				where (int?)r.RegionNo == regionNo
				select r.RegionName).FirstOrDefaultAsync(cancellationToken);
		}
		string centreName = null;
		if (!string.IsNullOrWhiteSpace(centreCode))
		{
			centreName = await (from c in _db.Centres.AsNoTracking()
				where c.CentreNo == centreCode
				select c.CentreName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, (normalizedMode == "named") ? "Result Sheet" : "Result Sheet (No Name)", centreCode, centreName, regionName);
		header.ResultDate = session.ResultDate;
		header.RowCount = rows.Count;
		return new ResultSheetReportDto
		{
			Header = header,
			Mode = normalizedMode,
			Rows = rows
		};
	}

	public async Task<CertificateReportDto> GetCertificatesAsync(int? regionNo, int? fromRoll, int? toRoll, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		bool flag;
		if (regionNo.HasValue)
		{
			int valueOrDefault = regionNo.GetValueOrDefault();
			if (valueOrDefault > 0)
			{
				flag = false;
				goto IL_0124;
			}
		}
		flag = true;
		goto IL_0124;
		IL_0124:
		if (flag)
		{
			throw new InvalidOperationException("Region is required for certificates.");
		}
		IQueryable<FormBalbodhini> query = from f in _db.FormBalbodhinis.AsNoTracking()
			where (int?)f.SessionNo == (int?)(short)session.SessionNo && f.RegionNo == regionNo && f.Result != null && f.Result.ToUpper() == "PASS"
			select f;
		if (fromRoll.HasValue && fromRoll.GetValueOrDefault() > 0)
		{
			query = query.Where((FormBalbodhini f) => (int?)f.RollNo >= fromRoll);
		}
		if (toRoll.HasValue && toRoll.GetValueOrDefault() > 0)
		{
			query = query.Where((FormBalbodhini f) => (int?)f.RollNo <= toRoll);
		}
		Region region = await _db.Regions.AsNoTracking().FirstOrDefaultAsync((Region r) => (int?)r.RegionNo == regionNo, cancellationToken);
		List<CertificateRowDto> rows = await (from f in query
			orderby f.RollNo
			select new CertificateRowDto
			{
				RollNo = f.RollNo,
				Name = f.Name,
				Gender = f.Gender,
				Grade = f.Grade,
				Result = f.Result,
				SpecialRank = f.SpecialRank,
				ExamCentre = f.ExamCentre,
				RegionName = ((region != null) ? region.RegionName : null)
			}).ToListAsync(cancellationToken);
		ReportHeaderDto header = BuildHeader(session, "Certificates", null, null, region?.RegionName);
		header.RowCount = rows.Count;
		return new CertificateReportDto
		{
			Header = header,
			Rows = rows
		};
	}

	public async Task<RegisterReportDto> GetRegisterAsync(int? regionNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		foreach (FormBalbodhini row in await _db.FormBalbodhinis.Where((FormBalbodhini f) => (int?)f.SessionNo == (int?)(short)session.SessionNo && f.Result != null && f.Result.Trim() == string.Empty).ToListAsync(cancellationToken))
		{
			row.Result = null;
		}
		await AssignDummyCentreCodesAsync(session.SessionNo, regionNo, cancellationToken);
		await _db.SaveChangesAsync(cancellationToken);
		IQueryable<FormBalbodhini> formsQuery = from f in _db.FormBalbodhinis.AsNoTracking()
			where (int?)f.SessionNo == (int?)(short)session.SessionNo
			select f;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			formsQuery = formsQuery.Where((FormBalbodhini f) => f.RegionNo == regionNo);
		}
		List<FormBalbodhini> forms = await formsQuery.ToListAsync(cancellationToken);
		int total = forms.Count;
		int passCount = forms.Count((FormBalbodhini f) => string.Equals(f.Result?.Trim(), "PASS", StringComparison.OrdinalIgnoreCase));
		int failCount = forms.Count((FormBalbodhini f) => string.Equals(f.Result?.Trim(), "FAIL", StringComparison.OrdinalIgnoreCase) && string.Equals(f.Grade?.Trim(), "X", StringComparison.OrdinalIgnoreCase));
		int absentCount = forms.Count((FormBalbodhini f) => string.Equals(f.Grade?.Trim(), "A", StringComparison.OrdinalIgnoreCase));
		int stoppedCount = forms.Count((FormBalbodhini f) => string.IsNullOrWhiteSpace(f.Result));
		string passPercent = ((total == 0) ? "0.00" : ((double)passCount * 100.0 / (double)total).ToString("0.00"));
		Dictionary<string, string> centreNames = await (from c in _db.Centres.AsNoTracking()
			select new { c.CentreNo, c.CentreName }).ToDictionaryAsync(c => c.CentreNo, c => c.CentreName, cancellationToken);
		Dictionary<int, string> regionNames = await (from r in _db.Regions.AsNoTracking()
			select new { r.RegionNo, r.RegionName }).ToDictionaryAsync(r => r.RegionNo, r => r.RegionName, cancellationToken);
		List<RegisterRowDto> grouped = (from f in forms
			group f by new { f.DummyCentreCode, f.ExamCentre, f.RegionNo } into g
			orderby g.Key.RegionNo, g.Key.DummyCentreCode, g.Key.ExamCentre
			select g).Select(g =>
		{
			string key = g.Key.ExamCentre ?? string.Empty;
			centreNames.TryGetValue(key, out var value);
			string value2 = null;
			int? regionNo2 = g.Key.RegionNo;
			if (regionNo2.HasValue)
			{
				int valueOrDefault = regionNo2.GetValueOrDefault();
				if (true)
				{
					regionNames.TryGetValue(valueOrDefault, out value2);
				}
			}
			return new RegisterRowDto
			{
				DummyCentreCode = g.Key.DummyCentreCode,
				ExamCentre = g.Key.ExamCentre,
				CentreName = value,
				RegionNo = g.Key.RegionNo,
				RegionName = value2,
				CandidateCount = g.Count(),
				PassCount = g.Count((FormBalbodhini f) => string.Equals(f.Result?.Trim(), "PASS", StringComparison.OrdinalIgnoreCase)),
				FailCount = g.Count((FormBalbodhini f) => string.Equals(f.Result?.Trim(), "FAIL", StringComparison.OrdinalIgnoreCase) && string.Equals(f.Grade?.Trim(), "X", StringComparison.OrdinalIgnoreCase)),
				AbsentCount = g.Count((FormBalbodhini f) => string.Equals(f.Grade?.Trim(), "A", StringComparison.OrdinalIgnoreCase))
			};
		}).ToList();
		List<RegisterDetailRowDto> detailRows = (from f in forms
			orderby f.RegionNo, f.DummyCentreCode, f.ExamCentre, f.RollNo
			select f).Select(delegate(FormBalbodhini f)
		{
			string key = f.ExamCentre ?? string.Empty;
			centreNames.TryGetValue(key, out var value);
			string value2 = null;
			int? regionNo2 = f.RegionNo;
			if (regionNo2.HasValue)
			{
				int valueOrDefault = regionNo2.GetValueOrDefault();
				if (true)
				{
					regionNames.TryGetValue(valueOrDefault, out value2);
				}
			}
			return new RegisterDetailRowDto
			{
				RollNo = f.RollNo,
				Name = f.Name,
				Marks1 = f.Marks1,
				TotMarks = f.TotMarks,
				Grade = f.Grade,
				SpecialRank = f.SpecialRank,
				DummyCentreCode = f.DummyCentreCode,
				ExamCentre = f.ExamCentre,
				CentreName = value,
				RegionNo = f.RegionNo,
				RegionName = value2
			};
		}).ToList();
		string filterRegionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionNames.TryGetValue(regionNo.Value, out filterRegionName);
		}
		ReportHeaderDto header = BuildHeader(session, (regionNo.HasValue && regionNo.GetValueOrDefault() > 0) ? "Region-wise Register" : "Register", null, null, filterRegionName);
		header.RowCount = detailRows.Count;
		return new RegisterReportDto
		{
			Header = header,
			TotalCandidates = total,
			PassCount = passCount,
			FailCount = failCount,
			AbsentCount = absentCount,
			StoppedCount = stoppedCount,
			PassPercent = passPercent,
			Rows = grouped,
			DetailRows = detailRows
		};
	}

	private async Task AssignDummyCentreCodesAsync(int sessionNo, int? regionNo, CancellationToken cancellationToken)
	{
		IQueryable<FormBalbodhini> query = _db.FormBalbodhinis.Where((FormBalbodhini f) => (int?)f.SessionNo == (int?)(short)sessionNo);
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormBalbodhini f) => f.RegionNo == regionNo);
		}
		List<FormBalbodhini> rows = await (from f in query
			orderby f.RegionNo, f.RollNo, f.ExamCentre, f.SrNo
			select f).ToListAsync(cancellationToken);
		foreach (FormBalbodhini row in rows)
		{
			row.DummyCentreCode = null;
		}
		foreach (IGrouping<int?, FormBalbodhini> regionGroup in from r in rows
			group r by r.RegionNo)
		{
			int code = 0;
			string previousCentre = null;
			foreach (FormBalbodhini row2 in from r in regionGroup
				orderby r.RollNo, r.ExamCentre, r.SrNo
				select r)
			{
				string centre = row2.ExamCentre?.Trim() ?? string.Empty;
				if (!string.Equals(centre, previousCentre, StringComparison.OrdinalIgnoreCase))
				{
					code++;
					previousCentre = centre;
				}
				row2.DummyCentreCode = code;
			}
		}
	}

	public async Task<CentreWiseStudentsReportDto> GetCentreWiseStudentsAsync(int? regionNo, CancellationToken cancellationToken)
	{
		Session session = await RequireDefaultSessionAsync(cancellationToken);
		IQueryable<FormBalbodhini> query = from f in _db.FormBalbodhinis.AsNoTracking()
			where (int?)f.SessionNo == (int?)(short)session.SessionNo && f.RollNo != (short?)null && f.ExamCentre != null && f.ExamCentre.Trim() != string.Empty
			select f;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			query = query.Where((FormBalbodhini f) => f.RegionNo == regionNo);
		}
		var forms = await query.Select((FormBalbodhini f) => new
		{
			ExamCentre = f.ExamCentre,
			RollNo = f.RollNo.Value
		}).ToListAsync(cancellationToken);
		List<string> centreNos = forms.Select(f => f.ExamCentre.Trim()).Distinct<string>(StringComparer.OrdinalIgnoreCase).ToList();
		List<CentreWiseStudentsRowDto> rows = CentreWiseStudentsBuilder.BuildRows(centreNames: await (from c in _db.Centres.AsNoTracking()
			where centreNos.Contains(c.CentreNo)
			select new { c.CentreNo, c.CentreName }).ToDictionaryAsync(c => c.CentreNo, c => c.CentreName, StringComparer.OrdinalIgnoreCase, cancellationToken), forms: forms.Select(f => ((string, int))(f.ExamCentre.Trim(), f.RollNo)));
		string regionName = null;
		if (regionNo.HasValue && regionNo.GetValueOrDefault() > 0)
		{
			regionName = await (from r in _db.Regions.AsNoTracking()
				where (int?)r.RegionNo == regionNo
				select r.RegionName).FirstOrDefaultAsync(cancellationToken);
		}
		ReportHeaderDto header = BuildHeader(session, "Centre-wise Students Appearing", null, null, regionName);
		header.TitleMr = "क\u0947\u0902द\u094dर\u093eन\u0941स\u093eर व\u093fद\u094dय\u093eर\u094dथ\u0940 स\u0902ख\u094dय\u093e";
		header.ExamName = "Balbodhini";
		header.RowCount = rows.Count;
		return new CentreWiseStudentsReportDto
		{
			Header = header,
			Rows = rows
		};
	}

	private async Task<Session> RequireDefaultSessionAsync(CancellationToken cancellationToken)
	{
		Session session = await _sessions.GetDefaultSessionAsync(cancellationToken);
		if (session == null)
		{
			throw new InvalidOperationException("Session not selected.");
		}
		return session;
	}

	private static ReportHeaderDto BuildHeader(Session session, string title, string? centreNo, string? centreName, string? regionName)
	{
		string text = session.SessionNo.ToString();
		return new ReportHeaderDto
		{
			SessionNo = session.SessionNo,
			Month = DvTtAakashConverter.NormalizeMonth(session.Month),
			Year = ((text.Length >= 4) ? text.Substring(0, 4) : text),
			Title = title,
			CentreNo = centreNo,
			CentreName = centreName,
			RegionName = regionName,
			ResultDate = session.ResultDate
		};
	}
}
