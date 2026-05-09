// @ts-nocheck
import { findByProps } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { logger } from "@vendetta/utils";
// Modules for searching, members, and profiles
const SearchStore = findByProps("getSearchResults");
const MemberStore = findByProps("getMember");
const UserProfileStore = findByProps("getUserProfile");
export default {
    onLoad: () => {
        logger.log("Staff Deep Scanner Loaded");
        // The logic for what to flag
        const flagRegex = /badword1|badword2|\[staff\]|\[admin\]|owner/i;
        after("getSearchResults", SearchStore, (args, results) => {
            const flaggedList = [];
            if (results && results.users) {
                results.users.forEach((user) => {
                    // 1. Check Global Name/Username
                    const name = user.globalName || user.username;
                    // 2. Check Server Tag (Nickname)
                    const guildId = args[0]?.guildId;
                    const member = guildId ? MemberStore.getMember(guildId, user.id) : null;
                    const nickname = member?.nick || "";
                    // 3. Check Profile Bio
                    const profile = UserProfileStore.getUserProfile(user.id);
                    const bio = profile?.bio || "";
                    // Evaluation logic
                    const isNameBad = flagRegex.test(name);
                    const isNickBad = flagRegex.test(nickname);
                    const isBioBad = flagRegex.test(bio);
                    if (isNameBad || isNickBad || isBioBad) {
                        flaggedList.push({
                            "User": name,
                            "ID": user.id,
                            "Flag": isNickBad ? "Server Tag" : (isBioBad ? "Bio" : "Username")
                        });
                    }
                });
                // Display the full list in the console
                if (flaggedList.length > 0) {
                    console.table(flaggedList);
                    logger.log(`⚠️ Deep Scan: ${flaggedList.length} inappropriate users flagged.`);
                }
            }
            return results;
        });
    },
    onUnload: () => { }
};
