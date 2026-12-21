import { sharedChart } from "../_chart_link.js";

export const onRequestGet = (context) => sharedChart(context, "en");
export const onRequestHead = onRequestGet;
