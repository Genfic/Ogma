namespace Ogma3.Infrastructure.ServiceRegistrations;

public static class SecurityHeaderPolicies
{
	public const string Lax = nameof(Lax);

	public static IServiceCollection AddCustomSecurityHeaderPolicies(this IServiceCollection services)
	{
		return services.AddSecurityHeaderPolicies(builder => {

			builder.SetDefaultPolicy(policy => {
				policy.AddFrameOptionsDeny();
				policy.AddXssProtectionBlock();
				policy.AddContentTypeOptionsNoSniff();
				policy.AddReferrerPolicyStrictOriginWhenCrossOrigin();
				policy.AddContentSecurityPolicy(csp => {
					csp.AddDefaultSrc()
						.Self();
					csp.AddImgSrc()
						.OverHttps();
					csp.AddStyleSrc()
						.Self()
						.UnsafeInline();
					csp.AddObjectSrc()
						.Self()
						.None();
					csp.AddFormAction()
						.Self();
					csp.AddFrameAncestors()
						.None();
					csp.AddScriptSrc()
						.Self()
						.WasmUnsafeEval()
						.WithNonce();
					csp.AddFrameSrc()
						.From("challenges.cloudflare.com");
					csp.AddConnectSrc()
						.Self()
						.From("cloudflareinsights.com");
				});
			});

			builder.AddPolicy(Lax, policy =>
				policy.AddContentSecurityPolicy(csp => {
					csp.AddScriptSrc()
						.Self()
						.UnsafeInline();
				})
			);
		});
	}
}