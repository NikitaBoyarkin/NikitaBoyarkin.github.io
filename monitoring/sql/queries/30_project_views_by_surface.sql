-- title: Контент: просмотры проектов по surface
-- description: project_viewed по поверхности (page / card / table / list / fresh) — где проект находят.
-- section: content
-- display: ActionsBarValue
-- date_range: -90d

SELECT
    coalesce(nullIf(toString(properties.surface), ''), '(none)') AS surface,
    uniq(toString(properties.slug)) AS projects_touched,
    count() AS views,
    uniq(person_id) AS people
FROM events
WHERE event = 'project_viewed'
  AND timestamp >= now() - INTERVAL 90 DAY
  AND {filters}
GROUP BY surface
ORDER BY views DESC
LIMIT 50
