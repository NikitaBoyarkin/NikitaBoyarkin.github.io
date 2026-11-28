-- title: Воронка: главная → проект → контакт
-- description: Последовательная воронка по людям за окно дашборда; шаг считается только после предыдущего.
-- section: funnel
-- display: ActionsTable
-- date_range: -90d

-- minIf() без совпадений отдаёт 1970-01-01, а не NULL, — поэтому каждый шаг
-- обёрнут в if(countIf(...) = 0, NULL, ...). Без обёртки шаги схлопываются.
WITH per_person AS (
    SELECT
        person_id,
        if(countIf(event = '$pageview' AND toString(properties.$pathname) IN ('/', '/en/')) = 0,
           NULL,
           minIf(timestamp, event = '$pageview' AND toString(properties.$pathname) IN ('/', '/en/'))) AS t_visit,
        if(countIf(event = 'project_viewed') = 0,
           NULL,
           minIf(timestamp, event = 'project_viewed')) AS t_project,
        if(countIf(event IN ({{contact_events}})) = 0,
           NULL,
           minIf(timestamp, event IN ({{contact_events}}))) AS t_contact
    FROM events
    WHERE timestamp >= now() - INTERVAL 90 DAY
      AND {filters}
    GROUP BY person_id
)
SELECT
    countIf(t_visit IS NOT NULL) AS step1_home,
    countIf(t_visit IS NOT NULL AND t_project >= t_visit) AS step2_project,
    countIf(t_visit IS NOT NULL AND t_project >= t_visit AND t_contact >= t_project) AS step3_contact
FROM per_person
LIMIT 10
