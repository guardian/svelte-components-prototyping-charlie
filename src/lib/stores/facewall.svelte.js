import { getJson, getGridImageUrl } from '$lib/helpers/util.js'

// https://media.gutools.co.uk/images/{id}?crop={x}_{y}_{width}_{height}.jpg
const gutoolsImage =
	/media\.gutools\.co\.uk\/images\/([a-f0-9]+)(?:\?crop=(\d+_\d+_\d+_\d+))?/i

// Facewall data from a Google Sheet (docsdata), used by the facewall atom.
// Kept separate from example.svelte.js, which other atoms share.

// Exported state cannot be reassigned. Replace properties on this object instead.
export const facewalldata = $state({})

export const getFacewallData = async (key) => {
	const data = await getJson(`https://interactive.guim.co.uk/docsdata-test/${key}.json`)
	const sheets = data?.sheets ?? {}

	for (const item of sheets.data ?? []) {
		const match = String(item.image ?? '').match(gutoolsImage)
		if (!match?.[1] || !match?.[2]) continue

		item.id = match[1]
		item.cropId = match[2]
		item.imageUrl = getGridImageUrl(item.id, item.cropId)
	}

	for (const property of Object.keys(facewalldata)) {
		delete facewalldata[property]
	}

	Object.assign(facewalldata, sheets)
}
