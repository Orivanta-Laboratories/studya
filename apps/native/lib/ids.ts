import { getRandomBytes } from "expo-crypto";

const UUID_BYTES = 16;
const TIMESTAMP_BYTES = 6;
const BYTE = 256;
const VERSION_BYTE = 6;
const VERSION_7 = 0x70;
const LOW_NIBBLE = 0x0f;
const VARIANT_BYTE = 8;
const VARIANT_RFC_9562 = 0x80;
const VARIANT_MASK = 0x3f;
const HEX = 16;
const HEX_PAIR = 2;
const GROUP_ENDS = [4, 6, 8, 10];

export function uuidv7(now: number = Date.now()): string {
	const bytes = getRandomBytes(UUID_BYTES);
	let time = now;
	for (let index = TIMESTAMP_BYTES - 1; index >= 0; index--) {
		bytes[index] = time % BYTE;
		time = Math.floor(time / BYTE);
	}
	bytes[VERSION_BYTE] = ((bytes[VERSION_BYTE] ?? 0) & LOW_NIBBLE) | VERSION_7;
	bytes[VARIANT_BYTE] =
		((bytes[VARIANT_BYTE] ?? 0) & VARIANT_MASK) | VARIANT_RFC_9562;

	return Array.from(bytes, (byte, index) => {
		const hex = byte.toString(HEX).padStart(HEX_PAIR, "0");
		return GROUP_ENDS.includes(index) ? `-${hex}` : hex;
	}).join("");
}
