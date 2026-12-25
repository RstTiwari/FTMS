import userDb from "../../models/coreModels/User.js";
import { resolveUserSidebar } from "../../Helper/resolveSidebar.js";

const sidebar = async (req, res, next) => {
    try {
        const user = await userDb.findOne({ _id: req.userId, removed: false });
        if (!user) {
            throw new Error("User not found");
        }
        const result = await resolveUserSidebar(user);
        res.status(200).json({
            success: 1,
            result,
        });
    } catch (error) {
        next(error);
    }
};

export default sidebar;
