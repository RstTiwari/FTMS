import checkDbForEntity from "../../Helper/databaseSelector.js";
import tenantSpecificData from "../../data/tenantData.js";
import { mergeListColumnPreferences } from "../../constants/listColumns.js";

const formPreferenceFilter = (tenantId, entity) => ({
    tenantId,
    entity,
    $or: [{ scope: "form" }, { scope: { $exists: false } }],
});

export const getOrCreateColumnPreferences = async (req, res, next) => {
    try {
        const { tenantId, entity } = req.query;
        let columnPrefDb = checkDbForEntity("columnPreference");
        let preferences = await columnPrefDb.findOne(
            formPreferenceFilter(tenantId, entity)
        );

        if (!preferences) {
            const defaultPreferences = tenantSpecificData.columns.map(
                (col) => ({
                    label: col.label,
                    value: col.value,
                    status: false,
                    id: col._id,
                })
            );
            preferences = new columnPrefDb({
                tenantId,
                entity,
                scope: "form",
                preferences: defaultPreferences,
            });
            await preferences.save();
        } else {
            const existingColumns = preferences.preferences.map(
                (pref) => pref.value
            );

            const newColumns = tenantSpecificData.columns.filter(
                (col) => !existingColumns.includes(col.value)
            );

            if (newColumns.length > 0) {
                newColumns.forEach((col) => {
                    preferences.preferences.push({
                        column: col.value,
                        status: false,
                    });
                });

                await preferences.save();
            }
        }

        res.status(200).json({
            success: 1,
            result: preferences.preferences,
        });
    } catch (error) {
        next(error);
    }
};

export const updateColumnPreferences = async (req, res, next) => {
    try {
        let { entity, tenantId } = req.query;
        let { value, status } = req.body;
        let columnPrefDb = checkDbForEntity("columnPreference");

        await columnPrefDb.updateOne(
            {
                ...formPreferenceFilter(tenantId, entity),
                "preferences.value": value,
            },
            { $set: { "preferences.$.status": status } }
        );

        res.status(200).json({
            success: 1,
            result: [],
        });
    } catch (error) {
        next(error);
    }
};

export const getOrCreateListColumnPreferences = async (req, res, next) => {
    try {
        const { tenantId, entity } = req.query;
        if (!tenantId || !entity) {
            throw new Error("tenantId and entity are required");
        }

        const columnPrefDb = checkDbForEntity("columnPreference");
        let preferences = await columnPrefDb.findOne({
            tenantId,
            entity,
            scope: "list",
        });

        const savedPreferences =
            preferences?.layoutVersion === 2 ? preferences.preferences : [];
        const merged = mergeListColumnPreferences(entity, savedPreferences);

        if (!preferences) {
            preferences = new columnPrefDb({
                tenantId,
                entity,
                scope: "list",
                layoutVersion: 2,
                preferences: merged.map((col) => ({
                    label: col.label,
                    value: col.key,
                    status: col.visible,
                })),
            });
            await preferences.save();
        } else {
            preferences.layoutVersion = 2;
            preferences.preferences = merged.map((col) => ({
                label: col.label,
                value: col.key,
                status: col.visible,
            }));
            await preferences.save();
        }

        res.status(200).json({
            success: 1,
            result: merged,
        });
    } catch (error) {
        next(error);
    }
};

export const updateListColumnPreferences = async (req, res, next) => {
    try {
        const { tenantId, entity } = req.query;
        const { visibleKeys } = req.body;

        if (!tenantId || !entity || !Array.isArray(visibleKeys)) {
            throw new Error("Invalid list column payload");
        }

        const merged = mergeListColumnPreferences(
            entity,
            visibleKeys.map((key) => ({ value: key, status: true }))
        ).map((col) => ({
            ...col,
            visible: col.locked ? true : visibleKeys.includes(col.key),
            status: col.locked ? true : visibleKeys.includes(col.key),
        }));

        const columnPrefDb = checkDbForEntity("columnPreference");
        await columnPrefDb.updateOne(
            { tenantId, entity, scope: "list" },
            {
                $set: {
                    preferences: merged.map((col) => ({
                        label: col.label,
                        value: col.key,
                        status: col.visible,
                    })),
                },
            },
            { upsert: true }
        );

        res.status(200).json({
            success: 1,
            result: merged,
        });
    } catch (error) {
        next(error);
    }
};
