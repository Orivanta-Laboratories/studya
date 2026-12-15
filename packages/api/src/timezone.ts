import { z } from "zod";

const TIMEZONE_MAX_LENGTH = 64;

export const timezoneInput = z.string().min(1).max(TIMEZONE_MAX_LENGTH);
