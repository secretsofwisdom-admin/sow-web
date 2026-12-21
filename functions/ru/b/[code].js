import { sharedChart } from "../../_chart_link.js";

export const onRequestGet = (context) => sharedChart(context, "ru");
export const onRequestHead = onRequestGet;
