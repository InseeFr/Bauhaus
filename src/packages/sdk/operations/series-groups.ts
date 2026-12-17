const jsonBody = (method: "POST" | "PUT", body: unknown) => ({
  method,
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify(body),
});

export const seriesGroupsApi = {
  getAllSeriesGroups: () => ["series-groups"],
  getSeriesGroupById: (id: string) => [`series-group/${id}`],
  createSeriesGroup: (group: unknown) => [
    "series-group",
    jsonBody("POST", group),
    (res: Response) => res.text(),
  ],
  updateSeriesGroup: (group: { id: string }) => [
    `series-group/${group.id}`,
    jsonBody("PUT", group),
    () => Promise.resolve(group.id),
  ],
  publishSeriesGroup: (group: { id: string }) => [
    `series-group/${group.id}/validate`,
    { method: "PUT" },
    (res: Response) => res.text(),
  ],
  getGroupsOfSeries: (seriesId: string) => [`series/${seriesId}/series-groups`],
  putGroupsOfSeries: (seriesId: string, groupIds: string[]) => [
    `series/${seriesId}/series-groups`,
    jsonBody("PUT", groupIds),
    () => Promise.resolve(seriesId),
  ],
};
