using Utils.Extensions;

namespace Utils.Tests.Extensions;

public sealed class FluentHelpersTests
{
	private sealed class Builder
	{
		public int Calls { get; private set; }

		public Builder Transform()
		{
			Calls++;
			return this;
		}
	}

	// Test If with a bool condition
	[Test]
	public async Task If_ConditionTrue_AppliesFunction()
	{
		var builder = new Builder();
		var result = builder.If(true, b => b.Transform());

		await Assert.That(ReferenceEquals(result, builder)).IsTrue();
		await Assert.That(builder.Calls).IsEqualTo(1);
	}

	[Test]
	public async Task If_ConditionFalse_ReturnsBuilder()
	{
		var builder = new Builder();
		var result = builder.If(false, b => b.Transform());

		await Assert.That(ReferenceEquals(result, builder)).IsTrue();
		await Assert.That(builder.Calls).IsEqualTo(0);
	}

	// Test If with a parameterless predicate
	[Test]
	public async Task If_PredicateTrue_AppliesFunction()
	{
		var builder = new Builder();
		var result = builder.If(() => true, b => b.Transform());

		await Assert.That(ReferenceEquals(result, builder)).IsTrue();
		await Assert.That(builder.Calls).IsEqualTo(1);
	}

	[Test]
	public async Task If_PredicateFalse_ReturnsBuilder()
	{
		var builder = new Builder();
		var result = builder.If(() => false, b => b.Transform());

		await Assert.That(ReferenceEquals(result, builder)).IsTrue();
		await Assert.That(builder.Calls).IsEqualTo(0);
	}

	// Test If with a predicate over the builder
	[Test]
	public async Task If_BuilderPredicateTrue_AppliesFunction()
	{
		var builder = new Builder();
		var result = builder.If(b => b.Calls == 0, b => b.Transform());

		await Assert.That(ReferenceEquals(result, builder)).IsTrue();
		await Assert.That(builder.Calls).IsEqualTo(1);
	}

	[Test]
	public async Task If_BuilderPredicateFalse_ReturnsBuilder()
	{
		var builder = new Builder();
		var result = builder.If(b => b.Calls > 0, b => b.Transform());

		await Assert.That(ReferenceEquals(result, builder)).IsTrue();
		await Assert.That(builder.Calls).IsEqualTo(0);
	}

	// The predicate receives the same builder instance the function gets
	[Test]
	public async Task If_BuilderPredicateReceivesBuilder()
	{
		var builder = new Builder();
		Builder? seen = null;
		var result = builder.If(
			b => {
				seen = b;
				return false;
			},
			b => b.Transform()
		);

		await Assert.That(ReferenceEquals(seen, builder)).IsTrue();
		await Assert.That(ReferenceEquals(result, builder)).IsTrue();
	}
}
