const UNITS = ["B", "KB", "MB", "GB", "TB", "PB", "EB"] as const;

/**
 * Formats a byte count in SI units, matching `convert(bytes, "bytes").to("best")`
 * (`1000 -> "1.00 KB"`); zero formats as `"0.00 B"` rather than `"0.00 bits"`.
 */
export const formatBytes = (bytes: number, decimals = 2): string => {
	let value = bytes;
	let unit = 0;
	while (Math.abs(value) >= 1000 && unit < UNITS.length - 1) {
		value /= 1000;
		unit++;
	}
	return `${value.toFixed(decimals)} ${UNITS[unit]}`;
};
