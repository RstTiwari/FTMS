const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const findDuplicateParty = async (
    database,
    { name, tenantId, excludeId }
) => {
    const normalizedName =
        typeof name === "string" ? name.trim() : "";

    if (!normalizedName) return null;

    return database.findOne({
        tenantId,
        name: {
            $regex: `^\\s*${escapeRegex(normalizedName)}\\s*$`,
            $options: "i",
        },
        ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    }).select("_id").lean();
};

export default findDuplicateParty;
