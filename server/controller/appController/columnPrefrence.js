import checkDbForEntity from "../../Helper/databaseSelector.js";
import tenantSpecificData from "../../data/tenantData.js";
import {
    getListColumnCatalog,
    LIST_CATALOG_VERSION,
    mergeListColumnPreferences,
} from "../../constants/listColumns.js";
import mongoose from "mongoose";

const formPreferenceFilter = (tenantId, entity) => ({
    tenantId,
    entity,
    $or: [{ scope: "form" }, { scope: { $exists: false } }],
});

const FORM_DEFAULT_ON = ["unit", "discountPercent", "gstPercent", "taxAmount"];

const normalizeFormPreferences = (saved = []) => {
    const statusByValue = {};
    saved.forEach((pref) => {
        const value = pref?.value || pref?.column;
        if (value && statusByValue[value] === undefined) {
            statusByValue[value] = !!pref.status;
        }
    });
    const hasValid = Object.keys(statusByValue).length > 0;
    return tenantSpecificData.columns.map((col) => ({
        label: col.label,
        value: col.value,
        status:
            statusByValue[col.value] !== undefined
                ? !!statusByValue[col.value]
                : FORM_DEFAULT_ON.includes(col.value),
    }));
};

export const getOrCreateColumnPreferences = async (req, res, next) => {
    try {
        const { tenantId, entity } = req.query;
        let columnPrefDb = checkDbForEntity("columnPreference");
        let preferences = await columnPrefDb.findOne(
            formPreferenceFilter(tenantId, entity)
        );

        if (!preferences) {
            preferences = new columnPrefDb({
                tenantId,
                entity,
                scope: "form",
                preferences: normalizeFormPreferences([]),
            });
            await preferences.save();
        } else {
            const nextPreferences = normalizeFormPreferences(
                preferences.preferences
            );
            const changed =
                JSON.stringify(preferences.preferences) !==
                JSON.stringify(nextPreferences);
            if (changed) {
                await columnPrefDb.updateOne(
                    { _id: preferences._id },
                    { $set: { preferences: nextPreferences } }
                );
                preferences.preferences = nextPreferences;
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
        const tenantObjectId = mongoose.Types.ObjectId.isValid(tenantId)
            ? new mongoose.Types.ObjectId(tenantId)
            : tenantId;
        let preferences = await columnPrefDb.findOne({
            $or: [{ tenantId: tenantObjectId }, { tenantId }],
            entity,
            scope: "list",
        });

        const savedPreferences =
            preferences?.layoutVersion === 2 ? preferences.preferences : [];
        let merged = mergeListColumnPreferences(entity, savedPreferences);
        const catalog = getListColumnCatalog(entity);
        if (catalog.length && merged.length < catalog.length) {
            merged = mergeListColumnPreferences(entity, []);
        }
        const savedKeys = new Set(
            (savedPreferences || []).map((item) => item.value || item.key || item.column)
        );
        const catalogKeys = merged.map((col) => col.key);
        const catalogHasNewColumns = catalogKeys.some((key) => !savedKeys.has(key));
        const catalogOutdated =
            (preferences?.catalogVersion || 0) < LIST_CATALOG_VERSION;

        if (catalogOutdated || catalogHasNewColumns) {
            merged = merged.map((col) => {
                if (
                    col.key === "grandTotal" &&
                    !savedKeys.has("grandTotal") &&
                    !savedKeys.has("amount")
                ) {
                    return { ...col, visible: col.defaultVisible, status: col.defaultVisible };
                }
                return col;
            });
        }

        if (!preferences) {
            preferences = new columnPrefDb({
                tenantId,
                entity,
                scope: "list",
                layoutVersion: 2,
                catalogVersion: LIST_CATALOG_VERSION,
                preferences: merged.map((col) => ({
                    label: col.label,
                    value: col.key,
                    status: col.visible,
                })),
            });
            await preferences.save();
        } else {
            const nextPreferences = merged.map((col) => ({
                label: col.label,
                value: col.key,
                status: col.visible,
            }));
            const changed =
                preferences.layoutVersion !== 2 ||
                catalogOutdated ||
                catalogHasNewColumns ||
                JSON.stringify(preferences.preferences) !==
                    JSON.stringify(nextPreferences);
            if (changed) {
                await columnPrefDb.updateOne(
                    { _id: preferences._id },
                    {
                        $set: {
                            layoutVersion: 2,
                            catalogVersion: LIST_CATALOG_VERSION,
                            preferences: nextPreferences,
                        },
                    }
                );
            }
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
        const tenantObjectId = mongoose.Types.ObjectId.isValid(tenantId)
            ? new mongoose.Types.ObjectId(tenantId)
            : tenantId;
        await columnPrefDb.updateOne(
            {
                $or: [{ tenantId: tenantObjectId }, { tenantId }],
                entity,
                scope: "list",
            },
            {
                $set: {
                    layoutVersion: 2,
                    catalogVersion: LIST_CATALOG_VERSION,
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
