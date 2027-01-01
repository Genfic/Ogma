import { Glob } from "bun";

export const dirsize = async (glob: string, filter?: (path: string) => boolean) => {
	const files = new Glob(glob).scan();

	let size = 0;
	for await (const file of files) {
		if (filter && !filter(file)) {
			continue;
		}
		const { size: s } = await Bun.file(file).stat();
		size += s;
	}

	return size;
};
