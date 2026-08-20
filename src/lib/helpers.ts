import dayjs from "dayjs";

export const formatDate = (
  date: string | Date | dayjs.Dayjs,
  format = "DD MMM YYYY"
): string => {
  return dayjs(date).format(format);
};