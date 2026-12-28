using Utils.Extensions;

namespace Utils.Tests.Extensions;

public sealed class TimeZoneInfoTests
{
	[Test]
	public async Task IanaId_UnknownId_ReturnsOriginalId()
	{
		var tzi = TimeZoneInfo.CreateCustomTimeZone("Fake/Zone", TimeSpan.FromHours(1), "Fake/Zone", "Fake/Zone");

		await Assert.That(tzi.IanaId).IsEqualTo("Fake/Zone");
	}

	[Test]
	public async Task IanaId_WindowsId_ConvertsToIana()
	{
		var tzi = TimeZoneInfo.CreateCustomTimeZone("Pacific Standard Time", TimeSpan.FromHours(-8), "PST", "PST");

		await Assert.That(tzi.IanaId).IsEqualTo("America/Los_Angeles");
	}

	[Test]
	public async Task IanaId_AlreadyIana_ReturnsUnchanged()
	{
		var tzi = TimeZoneInfo.CreateCustomTimeZone("America/Los_Angeles", TimeSpan.FromHours(-8), "PST", "PST");

		await Assert.That(tzi.IanaId).IsEqualTo("America/Los_Angeles");
	}
}
