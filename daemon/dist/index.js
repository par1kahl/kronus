#!/usr/bin/env bun
// @bun
var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  for (let key of __getOwnPropNames(mod))
    if (!__hasOwnProp.call(to, key))
      __defProp(to, key, {
        get: __accessProp.bind(mod, key),
        enumerable: true
      });
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __toCommonJS = (from) => {
  var entry = (__moduleCache ??= new WeakMap).get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function") {
    for (var key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(entry, key))
        __defProp(entry, key, {
          get: __accessProp.bind(from, key),
          enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
        });
  }
  __moduleCache.set(from, entry);
  return entry;
};
var __moduleCache;
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __require = import.meta.require;

// node_modules/grammy/out/filter.js
var require_filter = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.matchFilter = matchFilter;
  exports.parse = parse;
  exports.preprocess = preprocess;
  var filterQueryCache = new Map;
  function matchFilter(filter) {
    var _a;
    const queries = Array.isArray(filter) ? filter : [filter];
    const key = queries.join(",");
    const predicate = (_a = filterQueryCache.get(key)) !== null && _a !== undefined ? _a : (() => {
      const parsed = parse(queries);
      const pred = compile(parsed);
      filterQueryCache.set(key, pred);
      return pred;
    })();
    return (ctx) => predicate(ctx);
  }
  function parse(filter) {
    return Array.isArray(filter) ? filter.map((q) => q.split(":")) : [filter.split(":")];
  }
  function compile(parsed) {
    const preprocessed = parsed.flatMap((q) => check(q, preprocess(q)));
    const ltree = treeify(preprocessed);
    const predicate = arborist(ltree);
    return (ctx) => !!predicate(ctx.update, ctx);
  }
  function preprocess(filter) {
    const valid = UPDATE_KEYS;
    const expanded = [filter].flatMap((q) => {
      const [l1, l2, l3] = q;
      if (!(l1 in L1_SHORTCUTS))
        return [q];
      if (!l1 && !l2 && !l3)
        return [q];
      const targets = L1_SHORTCUTS[l1];
      const expanded2 = targets.map((s) => [s, l2, l3]);
      if (l2 === undefined)
        return expanded2;
      if (l2 in L2_SHORTCUTS && (l2 || l3))
        return expanded2;
      return expanded2.filter(([s]) => {
        var _a;
        return !!((_a = valid[s]) === null || _a === undefined ? undefined : _a[l2]);
      });
    }).flatMap((q) => {
      const [l1, l2, l3] = q;
      if (!(l2 in L2_SHORTCUTS))
        return [q];
      if (!l2 && !l3)
        return [q];
      const targets = L2_SHORTCUTS[l2];
      const expanded2 = targets.map((s) => [l1, s, l3]);
      if (l3 === undefined)
        return expanded2;
      return expanded2.filter(([, s]) => {
        var _a, _b;
        return !!((_b = (_a = valid[l1]) === null || _a === undefined ? undefined : _a[s]) === null || _b === undefined ? undefined : _b[l3]);
      });
    });
    if (expanded.length === 0) {
      throw new Error(`Shortcuts in '${filter.join(":")}' do not expand to any valid filter query`);
    }
    return expanded;
  }
  function check(original, preprocessed) {
    if (preprocessed.length === 0)
      throw new Error("Empty filter query given");
    const errors = preprocessed.map(checkOne).filter((r) => r !== true);
    if (errors.length === 0)
      return preprocessed;
    else if (errors.length === 1)
      throw new Error(errors[0]);
    else {
      throw new Error(`Invalid filter query '${original.join(":")}'. There are ${errors.length} errors after expanding the contained shortcuts: ${errors.join("; ")}`);
    }
  }
  function checkOne(filter) {
    const [l1, l2, l3, ...n] = filter;
    if (l1 === undefined)
      return "Empty filter query given";
    if (!(l1 in UPDATE_KEYS)) {
      const permitted = Object.keys(UPDATE_KEYS);
      return `Invalid L1 filter '${l1}' given in '${filter.join(":")}'. Permitted values are: ${permitted.map((k) => `'${k}'`).join(", ")}.`;
    }
    if (l2 === undefined)
      return true;
    const l1Obj = UPDATE_KEYS[l1];
    if (!(l2 in l1Obj)) {
      const permitted = Object.keys(l1Obj);
      return `Invalid L2 filter '${l2}' given in '${filter.join(":")}'. Permitted values are: ${permitted.map((k) => `'${k}'`).join(", ")}.`;
    }
    if (l3 === undefined)
      return true;
    const l2Obj = l1Obj[l2];
    if (!(l3 in l2Obj)) {
      const permitted = Object.keys(l2Obj);
      return `Invalid L3 filter '${l3}' given in '${filter.join(":")}'. ${permitted.length === 0 ? `No further filtering is possible after '${l1}:${l2}'.` : `Permitted values are: ${permitted.map((k) => `'${k}'`).join(", ")}.`}`;
    }
    if (n.length === 0)
      return true;
    return `Cannot filter further than three levels, ':${n.join(":")}' is invalid!`;
  }
  function treeify(paths) {
    var _a, _b;
    const tree = {};
    for (const [l1, l2, l3] of paths) {
      const subtree = (_a = tree[l1]) !== null && _a !== undefined ? _a : tree[l1] = {};
      if (l2 !== undefined) {
        const set = (_b = subtree[l2]) !== null && _b !== undefined ? _b : subtree[l2] = new Set;
        if (l3 !== undefined)
          set.add(l3);
      }
    }
    return tree;
  }
  function or(left, right) {
    return (obj, ctx) => left(obj, ctx) || right(obj, ctx);
  }
  function concat(get, test) {
    return (obj, ctx) => {
      const nextObj = get(obj, ctx);
      return nextObj && test(nextObj, ctx);
    };
  }
  function leaf(pred) {
    return (obj, ctx) => pred(obj, ctx) != null;
  }
  function arborist(tree) {
    const l1Predicates = Object.entries(tree).map(([l1, subtree]) => {
      const l1Pred = (obj) => obj[l1];
      const l2Predicates = Object.entries(subtree).map(([l2, set]) => {
        const l2Pred = (obj) => obj[l2];
        const l3Predicates = Array.from(set).map((l3) => {
          const l3Pred = l3 === "me" ? (obj, ctx) => {
            const me = ctx.me.id;
            return testMaybeArray(obj, (u) => u.id === me);
          } : (obj) => testMaybeArray(obj, (e) => e[l3] || e.type === l3);
          return l3Pred;
        });
        return l3Predicates.length === 0 ? leaf(l2Pred) : concat(l2Pred, l3Predicates.reduce(or));
      });
      return l2Predicates.length === 0 ? leaf(l1Pred) : concat(l1Pred, l2Predicates.reduce(or));
    });
    if (l1Predicates.length === 0) {
      throw new Error("Cannot create filter function for empty query");
    }
    return l1Predicates.reduce(or);
  }
  function testMaybeArray(t, pred) {
    const p = (x) => x != null && pred(x);
    return Array.isArray(t) ? t.some(p) : p(t);
  }
  var ENTITY_KEYS = {
    mention: {},
    hashtag: {},
    cashtag: {},
    bot_command: {},
    url: {},
    email: {},
    phone_number: {},
    bold: {},
    italic: {},
    underline: {},
    strikethrough: {},
    spoiler: {},
    blockquote: {},
    expandable_blockquote: {},
    code: {},
    pre: {},
    text_link: {},
    text_mention: {},
    custom_emoji: {}
  };
  var USER_KEYS = {
    me: {},
    is_bot: {},
    is_premium: {},
    added_to_attachment_menu: {}
  };
  var FORWARD_ORIGIN_KEYS = {
    user: {},
    hidden_user: {},
    chat: {},
    channel: {}
  };
  var STICKER_KEYS = {
    is_video: {},
    is_animated: {},
    premium_animation: {}
  };
  var REACTION_KEYS = {
    emoji: {},
    custom_emoji: {},
    paid: {}
  };
  var GIFT_INFO_KEYS = {
    can_be_upgraded: {},
    is_upgrade_separate: {},
    is_private: {}
  };
  var COMMON_MESSAGE_KEYS = {
    forward_origin: FORWARD_ORIGIN_KEYS,
    is_topic_message: {},
    is_automatic_forward: {},
    business_connection_id: {},
    text: {},
    animation: {},
    audio: {},
    document: {},
    paid_media: {},
    photo: {},
    sticker: STICKER_KEYS,
    story: {},
    video: {},
    video_note: {},
    voice: {},
    contact: {},
    dice: {},
    game: {},
    poll: {},
    venue: {},
    location: {},
    entities: ENTITY_KEYS,
    caption_entities: ENTITY_KEYS,
    caption: {},
    link_preview_options: {
      url: {},
      prefer_small_media: {},
      prefer_large_media: {},
      show_above_text: {}
    },
    effect_id: {},
    paid_star_count: {},
    has_media_spoiler: {},
    new_chat_title: {},
    new_chat_photo: {},
    delete_chat_photo: {},
    message_auto_delete_timer_changed: {},
    pinned_message: {},
    invoice: {},
    proximity_alert_triggered: {},
    chat_background_set: {},
    giveaway_created: {},
    giveaway: { only_new_members: {}, has_public_winners: {} },
    giveaway_winners: { only_new_members: {}, was_refunded: {} },
    giveaway_completed: {},
    gift: GIFT_INFO_KEYS,
    gift_upgrade_sent: GIFT_INFO_KEYS,
    unique_gift: { transfer_star_count: {} },
    paid_message_price_changed: {},
    video_chat_scheduled: {},
    video_chat_started: {},
    video_chat_ended: {},
    video_chat_participants_invited: {},
    web_app_data: {}
  };
  var MESSAGE_KEYS = {
    ...COMMON_MESSAGE_KEYS,
    direct_messages_topic: {},
    chat_owner_left: { new_owner: {} },
    chat_owner_changd: {},
    new_chat_members: USER_KEYS,
    left_chat_member: USER_KEYS,
    group_chat_created: {},
    supergroup_chat_created: {},
    migrate_to_chat_id: {},
    migrate_from_chat_id: {},
    successful_payment: {},
    refunded_payment: {},
    users_shared: {},
    chat_shared: {},
    connected_website: {},
    write_access_allowed: {},
    passport_data: {},
    boost_added: {},
    forum_topic_created: { is_name_implicit: {} },
    forum_topic_edited: { name: {}, icon_custom_emoji_id: {} },
    forum_topic_closed: {},
    forum_topic_reopened: {},
    general_forum_topic_hidden: {},
    general_forum_topic_unhidden: {},
    checklist: { others_can_add_tasks: {}, others_can_mark_tasks_as_done: {} },
    checklist_tasks_done: {},
    checklist_tasks_added: {},
    suggested_post_info: {},
    suggested_post_approved: {},
    suggested_post_approval_failed: {},
    suggested_post_declined: {},
    suggested_post_paid: {},
    suggested_post_refunded: {},
    sender_boost_count: {}
  };
  var CHANNEL_POST_KEYS = {
    ...COMMON_MESSAGE_KEYS,
    channel_chat_created: {},
    direct_message_price_changed: {},
    is_paid_post: {}
  };
  var BUSINESS_CONNECTION_KEYS = {
    can_reply: {},
    is_enabled: {}
  };
  var MESSAGE_REACTION_KEYS = {
    old_reaction: REACTION_KEYS,
    new_reaction: REACTION_KEYS
  };
  var MESSAGE_REACTION_COUNT_UPDATED_KEYS = {
    reactions: REACTION_KEYS
  };
  var CALLBACK_QUERY_KEYS = { data: {}, game_short_name: {} };
  var CHAT_MEMBER_UPDATED_KEYS = { from: USER_KEYS };
  var UPDATE_KEYS = {
    message: MESSAGE_KEYS,
    edited_message: MESSAGE_KEYS,
    channel_post: CHANNEL_POST_KEYS,
    edited_channel_post: CHANNEL_POST_KEYS,
    business_connection: BUSINESS_CONNECTION_KEYS,
    business_message: MESSAGE_KEYS,
    edited_business_message: MESSAGE_KEYS,
    deleted_business_messages: {},
    inline_query: {},
    chosen_inline_result: {},
    callback_query: CALLBACK_QUERY_KEYS,
    shipping_query: {},
    pre_checkout_query: {},
    poll: {},
    poll_answer: {},
    my_chat_member: CHAT_MEMBER_UPDATED_KEYS,
    chat_member: CHAT_MEMBER_UPDATED_KEYS,
    chat_join_request: {},
    message_reaction: MESSAGE_REACTION_KEYS,
    message_reaction_count: MESSAGE_REACTION_COUNT_UPDATED_KEYS,
    chat_boost: {},
    removed_chat_boost: {},
    purchased_paid_media: {}
  };
  var L1_SHORTCUTS = {
    "": ["message", "channel_post"],
    msg: ["message", "channel_post"],
    edit: ["edited_message", "edited_channel_post"]
  };
  var L2_SHORTCUTS = {
    "": ["entities", "caption_entities"],
    media: ["photo", "video"],
    file: [
      "photo",
      "animation",
      "audio",
      "document",
      "video",
      "video_note",
      "voice",
      "sticker"
    ]
  };
});

// node_modules/grammy/out/context.js
var require_context = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.Context = undefined;
  var filter_js_1 = require_filter();
  var checker = {
    filterQuery(filter) {
      const pred = (0, filter_js_1.matchFilter)(filter);
      return (ctx) => pred(ctx);
    },
    text(trigger) {
      const hasText = checker.filterQuery([":text", ":caption"]);
      const trg = triggerFn(trigger);
      return (ctx) => {
        var _a, _b;
        if (!hasText(ctx))
          return false;
        const msg = (_a = ctx.message) !== null && _a !== undefined ? _a : ctx.channelPost;
        const txt = (_b = msg.text) !== null && _b !== undefined ? _b : msg.caption;
        return match(ctx, txt, trg);
      };
    },
    command(command) {
      const hasEntities = checker.filterQuery(":entities:bot_command");
      const atCommands = new Set;
      const noAtCommands = new Set;
      toArray(command).forEach((cmd) => {
        if (cmd.startsWith("/")) {
          throw new Error(`Do not include '/' when registering command handlers (use '${cmd.substring(1)}' not '${cmd}')`);
        }
        const set = cmd.includes("@") ? atCommands : noAtCommands;
        set.add(cmd);
      });
      return (ctx) => {
        var _a, _b;
        if (!hasEntities(ctx))
          return false;
        const msg = (_a = ctx.message) !== null && _a !== undefined ? _a : ctx.channelPost;
        const txt = (_b = msg.text) !== null && _b !== undefined ? _b : msg.caption;
        return msg.entities.some((e) => {
          if (e.type !== "bot_command")
            return false;
          if (e.offset !== 0)
            return false;
          const cmd = txt.substring(1, e.length);
          if (noAtCommands.has(cmd) || atCommands.has(cmd)) {
            ctx.match = txt.substring(cmd.length + 1).trimStart();
            return true;
          }
          const index = cmd.indexOf("@");
          if (index === -1)
            return false;
          const atTarget = cmd.substring(index + 1).toLowerCase();
          const username = ctx.me.username.toLowerCase();
          if (atTarget !== username)
            return false;
          const atCommand = cmd.substring(0, index);
          if (noAtCommands.has(atCommand)) {
            ctx.match = txt.substring(cmd.length + 1).trimStart();
            return true;
          }
          return false;
        });
      };
    },
    reaction(reaction) {
      const hasMessageReaction = checker.filterQuery("message_reaction");
      const normalized = typeof reaction === "string" ? [{ type: "emoji", emoji: reaction }] : (Array.isArray(reaction) ? reaction : [reaction]).map((emoji2) => typeof emoji2 === "string" ? { type: "emoji", emoji: emoji2 } : emoji2);
      const emoji = new Set(normalized.filter((r) => r.type === "emoji").map((r) => r.emoji));
      const customEmoji = new Set(normalized.filter((r) => r.type === "custom_emoji").map((r) => r.custom_emoji_id));
      const paid = normalized.some((r) => r.type === "paid");
      return (ctx) => {
        if (!hasMessageReaction(ctx))
          return false;
        const { old_reaction, new_reaction } = ctx.messageReaction;
        for (const reaction2 of new_reaction) {
          let isOld = false;
          if (reaction2.type === "emoji") {
            for (const old of old_reaction) {
              if (old.type !== "emoji")
                continue;
              if (old.emoji === reaction2.emoji) {
                isOld = true;
                break;
              }
            }
          } else if (reaction2.type === "custom_emoji") {
            for (const old of old_reaction) {
              if (old.type !== "custom_emoji")
                continue;
              if (old.custom_emoji_id === reaction2.custom_emoji_id) {
                isOld = true;
                break;
              }
            }
          } else if (reaction2.type === "paid") {
            for (const old of old_reaction) {
              if (old.type !== "paid")
                continue;
              isOld = true;
              break;
            }
          } else {}
          if (isOld)
            continue;
          if (reaction2.type === "emoji") {
            if (emoji.has(reaction2.emoji))
              return true;
          } else if (reaction2.type === "custom_emoji") {
            if (customEmoji.has(reaction2.custom_emoji_id))
              return true;
          } else if (reaction2.type === "paid") {
            if (paid)
              return true;
          } else {
            return true;
          }
        }
        return false;
      };
    },
    chatType(chatType) {
      const set = new Set(toArray(chatType));
      return (ctx) => {
        var _a;
        return ((_a = ctx.chat) === null || _a === undefined ? undefined : _a.type) !== undefined && set.has(ctx.chat.type);
      };
    },
    callbackQuery(trigger) {
      const hasCallbackQuery = checker.filterQuery("callback_query:data");
      const trg = triggerFn(trigger);
      return (ctx) => hasCallbackQuery(ctx) && match(ctx, ctx.callbackQuery.data, trg);
    },
    gameQuery(trigger) {
      const hasGameQuery = checker.filterQuery("callback_query:game_short_name");
      const trg = triggerFn(trigger);
      return (ctx) => hasGameQuery(ctx) && match(ctx, ctx.callbackQuery.game_short_name, trg);
    },
    inlineQuery(trigger) {
      const hasInlineQuery = checker.filterQuery("inline_query");
      const trg = triggerFn(trigger);
      return (ctx) => hasInlineQuery(ctx) && match(ctx, ctx.inlineQuery.query, trg);
    },
    chosenInlineResult(trigger) {
      const hasChosenInlineResult = checker.filterQuery("chosen_inline_result");
      const trg = triggerFn(trigger);
      return (ctx) => hasChosenInlineResult(ctx) && match(ctx, ctx.chosenInlineResult.result_id, trg);
    },
    preCheckoutQuery(trigger) {
      const hasPreCheckoutQuery = checker.filterQuery("pre_checkout_query");
      const trg = triggerFn(trigger);
      return (ctx) => hasPreCheckoutQuery(ctx) && match(ctx, ctx.preCheckoutQuery.invoice_payload, trg);
    },
    shippingQuery(trigger) {
      const hasShippingQuery = checker.filterQuery("shipping_query");
      const trg = triggerFn(trigger);
      return (ctx) => hasShippingQuery(ctx) && match(ctx, ctx.shippingQuery.invoice_payload, trg);
    }
  };

  class Context {
    constructor(update, api, me) {
      this.update = update;
      this.api = api;
      this.me = me;
    }
    get message() {
      return this.update.message;
    }
    get editedMessage() {
      return this.update.edited_message;
    }
    get channelPost() {
      return this.update.channel_post;
    }
    get editedChannelPost() {
      return this.update.edited_channel_post;
    }
    get businessConnection() {
      return this.update.business_connection;
    }
    get businessMessage() {
      return this.update.business_message;
    }
    get editedBusinessMessage() {
      return this.update.edited_business_message;
    }
    get deletedBusinessMessages() {
      return this.update.deleted_business_messages;
    }
    get messageReaction() {
      return this.update.message_reaction;
    }
    get messageReactionCount() {
      return this.update.message_reaction_count;
    }
    get inlineQuery() {
      return this.update.inline_query;
    }
    get chosenInlineResult() {
      return this.update.chosen_inline_result;
    }
    get callbackQuery() {
      return this.update.callback_query;
    }
    get shippingQuery() {
      return this.update.shipping_query;
    }
    get preCheckoutQuery() {
      return this.update.pre_checkout_query;
    }
    get poll() {
      return this.update.poll;
    }
    get pollAnswer() {
      return this.update.poll_answer;
    }
    get myChatMember() {
      return this.update.my_chat_member;
    }
    get chatMember() {
      return this.update.chat_member;
    }
    get chatJoinRequest() {
      return this.update.chat_join_request;
    }
    get chatBoost() {
      return this.update.chat_boost;
    }
    get removedChatBoost() {
      return this.update.removed_chat_boost;
    }
    get purchasedPaidMedia() {
      return this.update.purchased_paid_media;
    }
    get msg() {
      var _a, _b, _c, _d, _e, _f, _g;
      return (_f = (_e = (_d = (_c = (_b = (_a = this.message) !== null && _a !== undefined ? _a : this.editedMessage) !== null && _b !== undefined ? _b : this.channelPost) !== null && _c !== undefined ? _c : this.editedChannelPost) !== null && _d !== undefined ? _d : this.businessMessage) !== null && _e !== undefined ? _e : this.editedBusinessMessage) !== null && _f !== undefined ? _f : (_g = this.callbackQuery) === null || _g === undefined ? undefined : _g.message;
    }
    get chat() {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j;
      return (_j = (_h = (_g = (_f = (_e = (_d = (_c = (_b = (_a = this.msg) !== null && _a !== undefined ? _a : this.deletedBusinessMessages) !== null && _b !== undefined ? _b : this.messageReaction) !== null && _c !== undefined ? _c : this.messageReactionCount) !== null && _d !== undefined ? _d : this.myChatMember) !== null && _e !== undefined ? _e : this.chatMember) !== null && _f !== undefined ? _f : this.chatJoinRequest) !== null && _g !== undefined ? _g : this.chatBoost) !== null && _h !== undefined ? _h : this.removedChatBoost) === null || _j === undefined ? undefined : _j.chat;
    }
    get senderChat() {
      var _a;
      return (_a = this.msg) === null || _a === undefined ? undefined : _a.sender_chat;
    }
    get from() {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s;
      return (_g = (_f = (_b = (_a = this.businessConnection) !== null && _a !== undefined ? _a : this.messageReaction) !== null && _b !== undefined ? _b : (_e = (_d = (_c = this.chatBoost) === null || _c === undefined ? undefined : _c.boost) !== null && _d !== undefined ? _d : this.removedChatBoost) === null || _e === undefined ? undefined : _e.source) === null || _f === undefined ? undefined : _f.user) !== null && _g !== undefined ? _g : (_s = (_r = (_q = (_p = (_o = (_m = (_l = (_k = (_j = (_h = this.callbackQuery) !== null && _h !== undefined ? _h : this.msg) !== null && _j !== undefined ? _j : this.inlineQuery) !== null && _k !== undefined ? _k : this.chosenInlineResult) !== null && _l !== undefined ? _l : this.shippingQuery) !== null && _m !== undefined ? _m : this.preCheckoutQuery) !== null && _o !== undefined ? _o : this.myChatMember) !== null && _p !== undefined ? _p : this.chatMember) !== null && _q !== undefined ? _q : this.chatJoinRequest) !== null && _r !== undefined ? _r : this.purchasedPaidMedia) === null || _s === undefined ? undefined : _s.from;
    }
    get msgId() {
      var _a, _b, _c, _d, _e;
      return (_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.message_id) !== null && _b !== undefined ? _b : (_c = this.messageReaction) === null || _c === undefined ? undefined : _c.message_id) !== null && _d !== undefined ? _d : (_e = this.messageReactionCount) === null || _e === undefined ? undefined : _e.message_id;
    }
    get chatId() {
      var _a, _b, _c;
      return (_b = (_a = this.chat) === null || _a === undefined ? undefined : _a.id) !== null && _b !== undefined ? _b : (_c = this.businessConnection) === null || _c === undefined ? undefined : _c.user_chat_id;
    }
    get inlineMessageId() {
      var _a, _b, _c;
      return (_b = (_a = this.callbackQuery) === null || _a === undefined ? undefined : _a.inline_message_id) !== null && _b !== undefined ? _b : (_c = this.chosenInlineResult) === null || _c === undefined ? undefined : _c.inline_message_id;
    }
    get businessConnectionId() {
      var _a, _b, _c, _d, _e;
      return (_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.business_connection_id) !== null && _b !== undefined ? _b : (_c = this.businessConnection) === null || _c === undefined ? undefined : _c.id) !== null && _d !== undefined ? _d : (_e = this.deletedBusinessMessages) === null || _e === undefined ? undefined : _e.business_connection_id;
    }
    entities(types) {
      var _a, _b;
      const message = this.msg;
      if (message === undefined)
        return [];
      const text = (_a = message.text) !== null && _a !== undefined ? _a : message.caption;
      if (text === undefined)
        return [];
      let entities = (_b = message.entities) !== null && _b !== undefined ? _b : message.caption_entities;
      if (entities === undefined)
        return [];
      if (types !== undefined) {
        const filters = new Set(toArray(types));
        entities = entities.filter((entity) => filters.has(entity.type));
      }
      return entities.map((entity) => ({
        ...entity,
        text: text.substring(entity.offset, entity.offset + entity.length)
      }));
    }
    reactions() {
      const emoji = [];
      const emojiAdded = [];
      const emojiKept = [];
      const emojiRemoved = [];
      const customEmoji = [];
      const customEmojiAdded = [];
      const customEmojiKept = [];
      const customEmojiRemoved = [];
      let paid = false;
      let paidAdded = false;
      const r = this.messageReaction;
      if (r !== undefined) {
        const { old_reaction, new_reaction } = r;
        for (const reaction of new_reaction) {
          if (reaction.type === "emoji") {
            emoji.push(reaction.emoji);
          } else if (reaction.type === "custom_emoji") {
            customEmoji.push(reaction.custom_emoji_id);
          } else if (reaction.type === "paid") {
            paid = paidAdded = true;
          }
        }
        for (const reaction of old_reaction) {
          if (reaction.type === "emoji") {
            emojiRemoved.push(reaction.emoji);
          } else if (reaction.type === "custom_emoji") {
            customEmojiRemoved.push(reaction.custom_emoji_id);
          } else if (reaction.type === "paid") {
            paidAdded = false;
          }
        }
        emojiAdded.push(...emoji);
        customEmojiAdded.push(...customEmoji);
        for (let i = 0;i < emojiRemoved.length; i++) {
          const len = emojiAdded.length;
          if (len === 0)
            break;
          const rem = emojiRemoved[i];
          for (let j = 0;j < len; j++) {
            if (rem === emojiAdded[j]) {
              emojiKept.push(rem);
              emojiRemoved.splice(i, 1);
              emojiAdded.splice(j, 1);
              i--;
              break;
            }
          }
        }
        for (let i = 0;i < customEmojiRemoved.length; i++) {
          const len = customEmojiAdded.length;
          if (len === 0)
            break;
          const rem = customEmojiRemoved[i];
          for (let j = 0;j < len; j++) {
            if (rem === customEmojiAdded[j]) {
              customEmojiKept.push(rem);
              customEmojiRemoved.splice(i, 1);
              customEmojiAdded.splice(j, 1);
              i--;
              break;
            }
          }
        }
      }
      return {
        emoji,
        emojiAdded,
        emojiKept,
        emojiRemoved,
        customEmoji,
        customEmojiAdded,
        customEmojiKept,
        customEmojiRemoved,
        paid,
        paidAdded
      };
    }
    has(filter) {
      return Context.has.filterQuery(filter)(this);
    }
    hasText(trigger) {
      return Context.has.text(trigger)(this);
    }
    hasCommand(command) {
      return Context.has.command(command)(this);
    }
    hasReaction(reaction) {
      return Context.has.reaction(reaction)(this);
    }
    hasChatType(chatType) {
      return Context.has.chatType(chatType)(this);
    }
    hasCallbackQuery(trigger) {
      return Context.has.callbackQuery(trigger)(this);
    }
    hasGameQuery(trigger) {
      return Context.has.gameQuery(trigger)(this);
    }
    hasInlineQuery(trigger) {
      return Context.has.inlineQuery(trigger)(this);
    }
    hasChosenInlineResult(trigger) {
      return Context.has.chosenInlineResult(trigger)(this);
    }
    hasPreCheckoutQuery(trigger) {
      return Context.has.preCheckoutQuery(trigger)(this);
    }
    hasShippingQuery(trigger) {
      return Context.has.shippingQuery(trigger)(this);
    }
    reply(text, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendMessage(orThrow(this.chatId, "sendMessage"), text, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithDraft(text, other, signal) {
      const msg = this.msg;
      return this.api.sendMessageDraft(orThrow(this.chatId, "sendMessageDraft"), this.update.update_id, text, {
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg === null || msg === undefined ? undefined : msg.message_thread_id } : {},
        ...other
      }, signal);
    }
    forwardMessage(chat_id, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.forwardMessage(chat_id, orThrow(this.chatId, "forwardMessage"), orThrow(this.msgId, "forwardMessage"), {
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    forwardMessages(chat_id, message_ids, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.forwardMessages(chat_id, orThrow(this.chatId, "forwardMessages"), message_ids, {
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    copyMessage(chat_id, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.copyMessage(chat_id, orThrow(this.chatId, "copyMessage"), orThrow(this.msgId, "copyMessage"), {
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    copyMessages(chat_id, message_ids, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.copyMessages(chat_id, orThrow(this.chatId, "copyMessages"), message_ids, {
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithPhoto(photo, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendPhoto(orThrow(this.chatId, "sendPhoto"), photo, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithAudio(audio, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendAudio(orThrow(this.chatId, "sendAudio"), audio, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithDocument(document2, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendDocument(orThrow(this.chatId, "sendDocument"), document2, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithVideo(video, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendVideo(orThrow(this.chatId, "sendVideo"), video, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithAnimation(animation, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendAnimation(orThrow(this.chatId, "sendAnimation"), animation, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithVoice(voice, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendVoice(orThrow(this.chatId, "sendVoice"), voice, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithVideoNote(video_note, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendVideoNote(orThrow(this.chatId, "sendVideoNote"), video_note, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithMediaGroup(media, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendMediaGroup(orThrow(this.chatId, "sendMediaGroup"), media, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithLocation(latitude, longitude, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendLocation(orThrow(this.chatId, "sendLocation"), latitude, longitude, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    editMessageLiveLocation(latitude, longitude, other, signal) {
      const inlineId = this.inlineMessageId;
      return inlineId !== undefined ? this.api.editMessageLiveLocationInline(inlineId, latitude, longitude, { business_connection_id: this.businessConnectionId, ...other }, signal) : this.api.editMessageLiveLocation(orThrow(this.chatId, "editMessageLiveLocation"), orThrow(this.msgId, "editMessageLiveLocation"), latitude, longitude, { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    stopMessageLiveLocation(other, signal) {
      const inlineId = this.inlineMessageId;
      return inlineId !== undefined ? this.api.stopMessageLiveLocationInline(inlineId, { business_connection_id: this.businessConnectionId, ...other }, signal) : this.api.stopMessageLiveLocation(orThrow(this.chatId, "stopMessageLiveLocation"), orThrow(this.msgId, "stopMessageLiveLocation"), { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    sendPaidMedia(star_count, media, other, signal) {
      var _a, _b;
      const msg = this.msg;
      return this.api.sendPaidMedia(orThrow(this.chatId, "sendPaidMedia"), star_count, media, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.direct_messages_topic) === null || _b === undefined ? undefined : _b.topic_id,
        ...other
      }, signal);
    }
    replyWithVenue(latitude, longitude, title, address, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendVenue(orThrow(this.chatId, "sendVenue"), latitude, longitude, title, address, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithContact(phone_number, first_name, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendContact(orThrow(this.chatId, "sendContact"), phone_number, first_name, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithPoll(question, options, other, signal) {
      const msg = this.msg;
      return this.api.sendPoll(orThrow(this.chatId, "sendPoll"), question, options, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        ...other
      }, signal);
    }
    replyWithChecklist(checklist, other, signal) {
      return this.api.sendChecklist(orThrow(this.businessConnectionId, "sendChecklist"), orThrow(this.chatId, "sendChecklist"), checklist, other, signal);
    }
    editMessageChecklist(checklist, other, signal) {
      var _a, _b, _c, _d;
      const msg = orThrow(this.msg, "editMessageChecklist");
      const target = (_d = (_b = (_a = msg.checklist_tasks_done) === null || _a === undefined ? undefined : _a.checklist_message) !== null && _b !== undefined ? _b : (_c = msg.checklist_tasks_added) === null || _c === undefined ? undefined : _c.checklist_message) !== null && _d !== undefined ? _d : msg;
      return this.api.editMessageChecklist(orThrow(this.businessConnectionId, "editMessageChecklist"), orThrow(target.chat.id, "editMessageChecklist"), orThrow(target.message_id, "editMessageChecklist"), checklist, other, signal);
    }
    replyWithDice(emoji, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendDice(orThrow(this.chatId, "sendDice"), emoji, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    replyWithChatAction(action, other, signal) {
      const msg = this.msg;
      return this.api.sendChatAction(orThrow(this.chatId, "sendChatAction"), action, {
        business_connection_id: this.businessConnectionId,
        message_thread_id: msg === null || msg === undefined ? undefined : msg.message_thread_id,
        ...other
      }, signal);
    }
    react(reaction, other, signal) {
      return this.api.setMessageReaction(orThrow(this.chatId, "setMessageReaction"), orThrow(this.msgId, "setMessageReaction"), typeof reaction === "string" ? [{ type: "emoji", emoji: reaction }] : (Array.isArray(reaction) ? reaction : [reaction]).map((emoji) => typeof emoji === "string" ? { type: "emoji", emoji } : emoji), other, signal);
    }
    getUserProfilePhotos(other, signal) {
      return this.api.getUserProfilePhotos(orThrow(this.from, "getUserProfilePhotos").id, other, signal);
    }
    getUserProfileAudios(other, signal) {
      return this.api.getUserProfileAudios(orThrow(this.from, "getUserProfileAudios").id, other, signal);
    }
    setUserEmojiStatus(other, signal) {
      return this.api.setUserEmojiStatus(orThrow(this.from, "setUserEmojiStatus").id, other, signal);
    }
    getUserChatBoosts(chat_id, signal) {
      return this.api.getUserChatBoosts(chat_id !== null && chat_id !== undefined ? chat_id : orThrow(this.chatId, "getUserChatBoosts"), orThrow(this.from, "getUserChatBoosts").id, signal);
    }
    getUserGifts(other, signal) {
      return this.api.getUserGifts(orThrow(this.from, "getUserGifts").id, other, signal);
    }
    getChatGifts(other, signal) {
      return this.api.getChatGifts(orThrow(this.chatId, "getChatGifts"), other, signal);
    }
    getBusinessConnection(signal) {
      return this.api.getBusinessConnection(orThrow(this.businessConnectionId, "getBusinessConnection"), signal);
    }
    getFile(signal) {
      var _a, _b, _c, _d, _e, _f;
      const m = orThrow(this.msg, "getFile");
      const file = m.photo !== undefined ? m.photo[m.photo.length - 1] : (_f = (_e = (_d = (_c = (_b = (_a = m.animation) !== null && _a !== undefined ? _a : m.audio) !== null && _b !== undefined ? _b : m.document) !== null && _c !== undefined ? _c : m.video) !== null && _d !== undefined ? _d : m.video_note) !== null && _e !== undefined ? _e : m.voice) !== null && _f !== undefined ? _f : m.sticker;
      return this.api.getFile(orThrow(file, "getFile").file_id, signal);
    }
    kickAuthor(...args) {
      return this.banAuthor(...args);
    }
    banAuthor(other, signal) {
      return this.api.banChatMember(orThrow(this.chatId, "banAuthor"), orThrow(this.from, "banAuthor").id, other, signal);
    }
    kickChatMember(...args) {
      return this.banChatMember(...args);
    }
    banChatMember(user_id, other, signal) {
      return this.api.banChatMember(orThrow(this.chatId, "banChatMember"), user_id, other, signal);
    }
    unbanChatMember(user_id, other, signal) {
      return this.api.unbanChatMember(orThrow(this.chatId, "unbanChatMember"), user_id, other, signal);
    }
    restrictAuthor(permissions, other, signal) {
      return this.api.restrictChatMember(orThrow(this.chatId, "restrictAuthor"), orThrow(this.from, "restrictAuthor").id, permissions, other, signal);
    }
    restrictChatMember(user_id, permissions, other, signal) {
      return this.api.restrictChatMember(orThrow(this.chatId, "restrictChatMember"), user_id, permissions, other, signal);
    }
    promoteAuthor(other, signal) {
      return this.api.promoteChatMember(orThrow(this.chatId, "promoteAuthor"), orThrow(this.from, "promoteAuthor").id, other, signal);
    }
    promoteChatMember(user_id, other, signal) {
      return this.api.promoteChatMember(orThrow(this.chatId, "promoteChatMember"), user_id, other, signal);
    }
    setChatAdministratorAuthorCustomTitle(custom_title, signal) {
      return this.api.setChatAdministratorCustomTitle(orThrow(this.chatId, "setChatAdministratorAuthorCustomTitle"), orThrow(this.from, "setChatAdministratorAuthorCustomTitle").id, custom_title, signal);
    }
    setChatAdministratorCustomTitle(user_id, custom_title, signal) {
      return this.api.setChatAdministratorCustomTitle(orThrow(this.chatId, "setChatAdministratorCustomTitle"), user_id, custom_title, signal);
    }
    setAuthorTag(tag, signal) {
      return this.api.setChatMemberTag(orThrow(this.chatId, "setChatMemberTag"), orThrow(this.from, "setChatMemberTag").id, tag, signal);
    }
    setChatMemberTag(user_id, tag, signal) {
      return this.api.setChatMemberTag(orThrow(this.chatId, "setChatMemberTag"), user_id, tag, signal);
    }
    banChatSenderChat(sender_chat_id, signal) {
      return this.api.banChatSenderChat(orThrow(this.chatId, "banChatSenderChat"), sender_chat_id, signal);
    }
    unbanChatSenderChat(sender_chat_id, signal) {
      return this.api.unbanChatSenderChat(orThrow(this.chatId, "unbanChatSenderChat"), sender_chat_id, signal);
    }
    setChatPermissions(permissions, other, signal) {
      return this.api.setChatPermissions(orThrow(this.chatId, "setChatPermissions"), permissions, other, signal);
    }
    exportChatInviteLink(signal) {
      return this.api.exportChatInviteLink(orThrow(this.chatId, "exportChatInviteLink"), signal);
    }
    createChatInviteLink(other, signal) {
      return this.api.createChatInviteLink(orThrow(this.chatId, "createChatInviteLink"), other, signal);
    }
    editChatInviteLink(invite_link, other, signal) {
      return this.api.editChatInviteLink(orThrow(this.chatId, "editChatInviteLink"), invite_link, other, signal);
    }
    createChatSubscriptionInviteLink(subscription_period, subscription_price, other, signal) {
      return this.api.createChatSubscriptionInviteLink(orThrow(this.chatId, "createChatSubscriptionInviteLink"), subscription_period, subscription_price, other, signal);
    }
    editChatSubscriptionInviteLink(invite_link, other, signal) {
      return this.api.editChatSubscriptionInviteLink(orThrow(this.chatId, "editChatSubscriptionInviteLink"), invite_link, other, signal);
    }
    revokeChatInviteLink(invite_link, signal) {
      return this.api.revokeChatInviteLink(orThrow(this.chatId, "editChatInviteLink"), invite_link, signal);
    }
    approveChatJoinRequest(user_id, signal) {
      return this.api.approveChatJoinRequest(orThrow(this.chatId, "approveChatJoinRequest"), user_id, signal);
    }
    declineChatJoinRequest(user_id, signal) {
      return this.api.declineChatJoinRequest(orThrow(this.chatId, "declineChatJoinRequest"), user_id, signal);
    }
    approveSuggestedPost(other, signal) {
      return this.api.approveSuggestedPost(orThrow(this.chatId, "approveSuggestedPost"), orThrow(this.msgId, "approveSuggestedPost"), other, signal);
    }
    declineSuggestedPost(other, signal) {
      return this.api.declineSuggestedPost(orThrow(this.chatId, "declineSuggestedPost"), orThrow(this.msgId, "declineSuggestedPost"), other, signal);
    }
    setChatPhoto(photo, signal) {
      return this.api.setChatPhoto(orThrow(this.chatId, "setChatPhoto"), photo, signal);
    }
    deleteChatPhoto(signal) {
      return this.api.deleteChatPhoto(orThrow(this.chatId, "deleteChatPhoto"), signal);
    }
    setChatTitle(title, signal) {
      return this.api.setChatTitle(orThrow(this.chatId, "setChatTitle"), title, signal);
    }
    setChatDescription(description, signal) {
      return this.api.setChatDescription(orThrow(this.chatId, "setChatDescription"), description, signal);
    }
    pinChatMessage(message_id, other, signal) {
      return this.api.pinChatMessage(orThrow(this.chatId, "pinChatMessage"), message_id, { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    unpinChatMessage(message_id, other, signal) {
      return this.api.unpinChatMessage(orThrow(this.chatId, "unpinChatMessage"), message_id, { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    unpinAllChatMessages(signal) {
      return this.api.unpinAllChatMessages(orThrow(this.chatId, "unpinAllChatMessages"), signal);
    }
    leaveChat(signal) {
      return this.api.leaveChat(orThrow(this.chatId, "leaveChat"), signal);
    }
    getChat(signal) {
      return this.api.getChat(orThrow(this.chatId, "getChat"), signal);
    }
    getChatAdministrators(signal) {
      return this.api.getChatAdministrators(orThrow(this.chatId, "getChatAdministrators"), signal);
    }
    getChatMembersCount(...args) {
      return this.getChatMemberCount(...args);
    }
    getChatMemberCount(signal) {
      return this.api.getChatMemberCount(orThrow(this.chatId, "getChatMemberCount"), signal);
    }
    getAuthor(signal) {
      return this.api.getChatMember(orThrow(this.chatId, "getAuthor"), orThrow(this.from, "getAuthor").id, signal);
    }
    getChatMember(user_id, signal) {
      return this.api.getChatMember(orThrow(this.chatId, "getChatMember"), user_id, signal);
    }
    setChatStickerSet(sticker_set_name, signal) {
      return this.api.setChatStickerSet(orThrow(this.chatId, "setChatStickerSet"), sticker_set_name, signal);
    }
    deleteChatStickerSet(signal) {
      return this.api.deleteChatStickerSet(orThrow(this.chatId, "deleteChatStickerSet"), signal);
    }
    createForumTopic(name, other, signal) {
      return this.api.createForumTopic(orThrow(this.chatId, "createForumTopic"), name, other, signal);
    }
    editForumTopic(other, signal) {
      const message = orThrow(this.msg, "editForumTopic");
      const thread = orThrow(message.message_thread_id, "editForumTopic");
      return this.api.editForumTopic(message.chat.id, thread, other, signal);
    }
    closeForumTopic(signal) {
      const message = orThrow(this.msg, "closeForumTopic");
      const thread = orThrow(message.message_thread_id, "closeForumTopic");
      return this.api.closeForumTopic(message.chat.id, thread, signal);
    }
    reopenForumTopic(signal) {
      const message = orThrow(this.msg, "reopenForumTopic");
      const thread = orThrow(message.message_thread_id, "reopenForumTopic");
      return this.api.reopenForumTopic(message.chat.id, thread, signal);
    }
    deleteForumTopic(signal) {
      const message = orThrow(this.msg, "deleteForumTopic");
      const thread = orThrow(message.message_thread_id, "deleteForumTopic");
      return this.api.deleteForumTopic(message.chat.id, thread, signal);
    }
    unpinAllForumTopicMessages(signal) {
      const message = orThrow(this.msg, "unpinAllForumTopicMessages");
      const thread = orThrow(message.message_thread_id, "unpinAllForumTopicMessages");
      return this.api.unpinAllForumTopicMessages(message.chat.id, thread, signal);
    }
    editGeneralForumTopic(name, signal) {
      return this.api.editGeneralForumTopic(orThrow(this.chatId, "editGeneralForumTopic"), name, signal);
    }
    closeGeneralForumTopic(signal) {
      return this.api.closeGeneralForumTopic(orThrow(this.chatId, "closeGeneralForumTopic"), signal);
    }
    reopenGeneralForumTopic(signal) {
      return this.api.reopenGeneralForumTopic(orThrow(this.chatId, "reopenGeneralForumTopic"), signal);
    }
    hideGeneralForumTopic(signal) {
      return this.api.hideGeneralForumTopic(orThrow(this.chatId, "hideGeneralForumTopic"), signal);
    }
    unhideGeneralForumTopic(signal) {
      return this.api.unhideGeneralForumTopic(orThrow(this.chatId, "unhideGeneralForumTopic"), signal);
    }
    unpinAllGeneralForumTopicMessages(signal) {
      return this.api.unpinAllGeneralForumTopicMessages(orThrow(this.chatId, "unpinAllGeneralForumTopicMessages"), signal);
    }
    answerCallbackQuery(other, signal) {
      return this.api.answerCallbackQuery(orThrow(this.callbackQuery, "answerCallbackQuery").id, typeof other === "string" ? { text: other } : other, signal);
    }
    setChatMenuButton(other, signal) {
      return this.api.setChatMenuButton(other, signal);
    }
    getChatMenuButton(other, signal) {
      return this.api.getChatMenuButton(other, signal);
    }
    setMyDefaultAdministratorRights(other, signal) {
      return this.api.setMyDefaultAdministratorRights(other, signal);
    }
    getMyDefaultAdministratorRights(other, signal) {
      return this.api.getMyDefaultAdministratorRights(other, signal);
    }
    editMessageText(text, other, signal) {
      var _a, _b, _c, _d, _e;
      const inlineId = this.inlineMessageId;
      return inlineId !== undefined ? this.api.editMessageTextInline(inlineId, text, { business_connection_id: this.businessConnectionId, ...other }, signal) : this.api.editMessageText(orThrow(this.chatId, "editMessageText"), orThrow((_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.message_id) !== null && _b !== undefined ? _b : (_c = this.messageReaction) === null || _c === undefined ? undefined : _c.message_id) !== null && _d !== undefined ? _d : (_e = this.messageReactionCount) === null || _e === undefined ? undefined : _e.message_id, "editMessageText"), text, { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    editMessageCaption(other, signal) {
      var _a, _b, _c, _d, _e;
      const inlineId = this.inlineMessageId;
      return inlineId !== undefined ? this.api.editMessageCaptionInline(inlineId, { business_connection_id: this.businessConnectionId, ...other }, signal) : this.api.editMessageCaption(orThrow(this.chatId, "editMessageCaption"), orThrow((_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.message_id) !== null && _b !== undefined ? _b : (_c = this.messageReaction) === null || _c === undefined ? undefined : _c.message_id) !== null && _d !== undefined ? _d : (_e = this.messageReactionCount) === null || _e === undefined ? undefined : _e.message_id, "editMessageCaption"), { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    editMessageMedia(media, other, signal) {
      var _a, _b, _c, _d, _e;
      const inlineId = this.inlineMessageId;
      return inlineId !== undefined ? this.api.editMessageMediaInline(inlineId, media, { business_connection_id: this.businessConnectionId, ...other }, signal) : this.api.editMessageMedia(orThrow(this.chatId, "editMessageMedia"), orThrow((_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.message_id) !== null && _b !== undefined ? _b : (_c = this.messageReaction) === null || _c === undefined ? undefined : _c.message_id) !== null && _d !== undefined ? _d : (_e = this.messageReactionCount) === null || _e === undefined ? undefined : _e.message_id, "editMessageMedia"), media, { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    editMessageReplyMarkup(other, signal) {
      var _a, _b, _c, _d, _e;
      const inlineId = this.inlineMessageId;
      return inlineId !== undefined ? this.api.editMessageReplyMarkupInline(inlineId, { business_connection_id: this.businessConnectionId, ...other }, signal) : this.api.editMessageReplyMarkup(orThrow(this.chatId, "editMessageReplyMarkup"), orThrow((_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.message_id) !== null && _b !== undefined ? _b : (_c = this.messageReaction) === null || _c === undefined ? undefined : _c.message_id) !== null && _d !== undefined ? _d : (_e = this.messageReactionCount) === null || _e === undefined ? undefined : _e.message_id, "editMessageReplyMarkup"), { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    stopPoll(other, signal) {
      var _a, _b, _c, _d, _e;
      return this.api.stopPoll(orThrow(this.chatId, "stopPoll"), orThrow((_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.message_id) !== null && _b !== undefined ? _b : (_c = this.messageReaction) === null || _c === undefined ? undefined : _c.message_id) !== null && _d !== undefined ? _d : (_e = this.messageReactionCount) === null || _e === undefined ? undefined : _e.message_id, "stopPoll"), { business_connection_id: this.businessConnectionId, ...other }, signal);
    }
    deleteMessage(signal) {
      var _a, _b, _c, _d, _e;
      return this.api.deleteMessage(orThrow(this.chatId, "deleteMessage"), orThrow((_d = (_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.message_id) !== null && _b !== undefined ? _b : (_c = this.messageReaction) === null || _c === undefined ? undefined : _c.message_id) !== null && _d !== undefined ? _d : (_e = this.messageReactionCount) === null || _e === undefined ? undefined : _e.message_id, "deleteMessage"), signal);
    }
    deleteMessages(message_ids, signal) {
      return this.api.deleteMessages(orThrow(this.chatId, "deleteMessages"), message_ids, signal);
    }
    deleteBusinessMessages(message_ids, signal) {
      return this.api.deleteBusinessMessages(orThrow(this.businessConnectionId, "deleteBusinessMessages"), message_ids, signal);
    }
    setBusinessAccountName(first_name, other, signal) {
      return this.api.setBusinessAccountName(orThrow(this.businessConnectionId, "setBusinessAccountName"), first_name, other, signal);
    }
    setBusinessAccountUsername(username, signal) {
      return this.api.setBusinessAccountUsername(orThrow(this.businessConnectionId, "setBusinessAccountUsername"), username, signal);
    }
    setBusinessAccountBio(bio, signal) {
      return this.api.setBusinessAccountBio(orThrow(this.businessConnectionId, "setBusinessAccountBio"), bio, signal);
    }
    setBusinessAccountProfilePhoto(photo, other, signal) {
      return this.api.setBusinessAccountProfilePhoto(orThrow(this.businessConnectionId, "setBusinessAccountProfilePhoto"), photo, other, signal);
    }
    removeBusinessAccountProfilePhoto(other, signal) {
      return this.api.removeBusinessAccountProfilePhoto(orThrow(this.businessConnectionId, "removeBusinessAccountProfilePhoto"), other, signal);
    }
    setBusinessAccountGiftSettings(show_gift_button, accepted_gift_types, signal) {
      return this.api.setBusinessAccountGiftSettings(orThrow(this.businessConnectionId, "setBusinessAccountGiftSettings"), show_gift_button, accepted_gift_types, signal);
    }
    getBusinessAccountStarBalance(signal) {
      return this.api.getBusinessAccountStarBalance(orThrow(this.businessConnectionId, "getBusinessAccountStarBalance"), signal);
    }
    transferBusinessAccountStars(star_count, signal) {
      return this.api.transferBusinessAccountStars(orThrow(this.businessConnectionId, "transferBusinessAccountStars"), star_count, signal);
    }
    getBusinessAccountGifts(other, signal) {
      return this.api.getBusinessAccountGifts(orThrow(this.businessConnectionId, "getBusinessAccountGifts"), other, signal);
    }
    convertGiftToStars(owned_gift_id, signal) {
      return this.api.convertGiftToStars(orThrow(this.businessConnectionId, "convertGiftToStars"), owned_gift_id, signal);
    }
    upgradeGift(owned_gift_id, other, signal) {
      return this.api.upgradeGift(orThrow(this.businessConnectionId, "upgradeGift"), owned_gift_id, other, signal);
    }
    transferGift(owned_gift_id, new_owner_chat_id, star_count, signal) {
      return this.api.transferGift(orThrow(this.businessConnectionId, "transferGift"), owned_gift_id, new_owner_chat_id, star_count, signal);
    }
    postStory(content, active_period, other, signal) {
      return this.api.postStory(orThrow(this.businessConnectionId, "postStory"), content, active_period, other, signal);
    }
    repostStory(active_period, other, signal) {
      var _a;
      const story = orThrow((_a = this.msg) === null || _a === undefined ? undefined : _a.story, "repostStory");
      return this.api.repostStory(orThrow(this.businessConnectionId, "repostStory"), story.chat.id, story.id, active_period, other, signal);
    }
    editStory(story_id, content, other, signal) {
      return this.api.editStory(orThrow(this.businessConnectionId, "editStory"), story_id, content, other, signal);
    }
    deleteStory(story_id, signal) {
      return this.api.deleteStory(orThrow(this.businessConnectionId, "deleteStory"), story_id, signal);
    }
    replyWithSticker(sticker, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendSticker(orThrow(this.chatId, "sendSticker"), sticker, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    getCustomEmojiStickers(signal) {
      var _a, _b;
      return this.api.getCustomEmojiStickers(((_b = (_a = this.msg) === null || _a === undefined ? undefined : _a.entities) !== null && _b !== undefined ? _b : []).filter((e) => e.type === "custom_emoji").map((e) => e.custom_emoji_id), signal);
    }
    replyWithGift(gift_id, other, signal) {
      return this.api.sendGift(orThrow(this.from, "sendGift").id, gift_id, other, signal);
    }
    giftPremiumSubscription(month_count, star_count, other, signal) {
      return this.api.giftPremiumSubscription(orThrow(this.from, "giftPremiumSubscription").id, month_count, star_count, other, signal);
    }
    replyWithGiftToChannel(gift_id, other, signal) {
      return this.api.sendGiftToChannel(orThrow(this.chat, "sendGift").id, gift_id, other, signal);
    }
    answerInlineQuery(results, other, signal) {
      return this.api.answerInlineQuery(orThrow(this.inlineQuery, "answerInlineQuery").id, results, other, signal);
    }
    savePreparedInlineMessage(result, other, signal) {
      return this.api.savePreparedInlineMessage(orThrow(this.from, "savePreparedInlineMessage").id, result, other, signal);
    }
    replyWithInvoice(title, description, payload, currency, prices, other, signal) {
      var _a;
      const msg = this.msg;
      return this.api.sendInvoice(orThrow(this.chatId, "sendInvoice"), title, description, payload, currency, prices, {
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        direct_messages_topic_id: (_a = msg === null || msg === undefined ? undefined : msg.direct_messages_topic) === null || _a === undefined ? undefined : _a.topic_id,
        ...other
      }, signal);
    }
    answerShippingQuery(ok, other, signal) {
      return this.api.answerShippingQuery(orThrow(this.shippingQuery, "answerShippingQuery").id, ok, other, signal);
    }
    answerPreCheckoutQuery(ok, other, signal) {
      return this.api.answerPreCheckoutQuery(orThrow(this.preCheckoutQuery, "answerPreCheckoutQuery").id, ok, typeof other === "string" ? { error_message: other } : other, signal);
    }
    refundStarPayment(signal) {
      var _a;
      return this.api.refundStarPayment(orThrow(this.from, "refundStarPayment").id, orThrow((_a = this.msg) === null || _a === undefined ? undefined : _a.successful_payment, "refundStarPayment").telegram_payment_charge_id, signal);
    }
    editUserStarSubscription(telegram_payment_charge_id, is_canceled, signal) {
      return this.api.editUserStarSubscription(orThrow(this.from, "editUserStarSubscription").id, telegram_payment_charge_id, is_canceled, signal);
    }
    verifyUser(other, signal) {
      return this.api.verifyUser(orThrow(this.from, "verifyUser").id, other, signal);
    }
    verifyChat(other, signal) {
      return this.api.verifyChat(orThrow(this.chatId, "verifyChat"), other, signal);
    }
    removeUserVerification(signal) {
      return this.api.removeUserVerification(orThrow(this.from, "removeUserVerification").id, signal);
    }
    removeChatVerification(signal) {
      return this.api.removeChatVerification(orThrow(this.chatId, "removeChatVerification"), signal);
    }
    readBusinessMessage(signal) {
      return this.api.readBusinessMessage(orThrow(this.businessConnectionId, "readBusinessMessage"), orThrow(this.chatId, "readBusinessMessage"), orThrow(this.msgId, "readBusinessMessage"), signal);
    }
    setPassportDataErrors(errors, signal) {
      return this.api.setPassportDataErrors(orThrow(this.from, "setPassportDataErrors").id, errors, signal);
    }
    replyWithGame(game_short_name, other, signal) {
      const msg = this.msg;
      return this.api.sendGame(orThrow(this.chatId, "sendGame"), game_short_name, {
        business_connection_id: this.businessConnectionId,
        ...(msg === null || msg === undefined ? undefined : msg.is_topic_message) ? { message_thread_id: msg.message_thread_id } : {},
        ...other
      }, signal);
    }
  }
  exports.Context = Context;
  Context.has = checker;
  function orThrow(value, method) {
    if (value === undefined) {
      throw new Error(`Missing information for API call to ${method}`);
    }
    return value;
  }
  function triggerFn(trigger) {
    return toArray(trigger).map((t) => typeof t === "string" ? (txt) => txt === t ? t : null : (txt) => txt.match(t));
  }
  function match(ctx, content, triggers) {
    for (const t of triggers) {
      const res = t(content);
      if (res) {
        ctx.match = res;
        return true;
      }
    }
    return false;
  }
  function toArray(e) {
    return Array.isArray(e) ? e : [e];
  }
});

// node_modules/grammy/out/composer.js
var require_composer = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.Composer = exports.BotError = undefined;
  exports.run = run;
  var context_js_1 = require_context();

  class BotError extends Error {
    constructor(error, ctx) {
      super(generateBotErrorMessage(error));
      this.error = error;
      this.ctx = ctx;
      this.name = "BotError";
      if (error instanceof Error)
        this.stack = error.stack;
    }
  }
  exports.BotError = BotError;
  function generateBotErrorMessage(error) {
    let msg;
    if (error instanceof Error) {
      msg = `${error.name} in middleware: ${error.message}`;
    } else {
      const type = typeof error;
      msg = `Non-error value of type ${type} thrown in middleware`;
      switch (type) {
        case "bigint":
        case "boolean":
        case "number":
        case "symbol":
          msg += `: ${error}`;
          break;
        case "string":
          msg += `: ${String(error).substring(0, 50)}`;
          break;
        default:
          msg += "!";
          break;
      }
    }
    return msg;
  }
  function flatten(mw) {
    return typeof mw === "function" ? mw : (ctx, next) => mw.middleware()(ctx, next);
  }
  function concat(first, andThen) {
    return async (ctx, next) => {
      let nextCalled = false;
      await first(ctx, async () => {
        if (nextCalled)
          throw new Error("`next` already called before!");
        else
          nextCalled = true;
        await andThen(ctx, next);
      });
    };
  }
  function pass(_ctx, next) {
    return next();
  }
  var leaf = () => Promise.resolve();
  async function run(middleware, ctx) {
    await middleware(ctx, leaf);
  }

  class Composer {
    constructor(...middleware) {
      this.handler = middleware.length === 0 ? pass : middleware.map(flatten).reduce(concat);
    }
    middleware() {
      return this.handler;
    }
    use(...middleware) {
      const composer = new Composer(...middleware);
      this.handler = concat(this.handler, flatten(composer));
      return composer;
    }
    on(filter, ...middleware) {
      return this.filter(context_js_1.Context.has.filterQuery(filter), ...middleware);
    }
    hears(trigger, ...middleware) {
      return this.filter(context_js_1.Context.has.text(trigger), ...middleware);
    }
    command(command, ...middleware) {
      return this.filter(context_js_1.Context.has.command(command), ...middleware);
    }
    reaction(reaction, ...middleware) {
      return this.filter(context_js_1.Context.has.reaction(reaction), ...middleware);
    }
    chatType(chatType, ...middleware) {
      return this.filter(context_js_1.Context.has.chatType(chatType), ...middleware);
    }
    callbackQuery(trigger, ...middleware) {
      return this.filter(context_js_1.Context.has.callbackQuery(trigger), ...middleware);
    }
    gameQuery(trigger, ...middleware) {
      return this.filter(context_js_1.Context.has.gameQuery(trigger), ...middleware);
    }
    inlineQuery(trigger, ...middleware) {
      return this.filter(context_js_1.Context.has.inlineQuery(trigger), ...middleware);
    }
    chosenInlineResult(resultId, ...middleware) {
      return this.filter(context_js_1.Context.has.chosenInlineResult(resultId), ...middleware);
    }
    preCheckoutQuery(trigger, ...middleware) {
      return this.filter(context_js_1.Context.has.preCheckoutQuery(trigger), ...middleware);
    }
    shippingQuery(trigger, ...middleware) {
      return this.filter(context_js_1.Context.has.shippingQuery(trigger), ...middleware);
    }
    filter(predicate, ...middleware) {
      const composer = new Composer(...middleware);
      this.branch(predicate, composer, pass);
      return composer;
    }
    drop(predicate, ...middleware) {
      return this.filter(async (ctx) => !await predicate(ctx), ...middleware);
    }
    fork(...middleware) {
      const composer = new Composer(...middleware);
      const fork = flatten(composer);
      this.use((ctx, next) => Promise.all([next(), run(fork, ctx)]));
      return composer;
    }
    lazy(middlewareFactory) {
      return this.use(async (ctx, next) => {
        const middleware = await middlewareFactory(ctx);
        const arr = Array.isArray(middleware) ? middleware : [middleware];
        await flatten(new Composer(...arr))(ctx, next);
      });
    }
    route(router, routeHandlers, fallback = pass) {
      return this.lazy(async (ctx) => {
        var _a;
        const route = await router(ctx);
        return (_a = route === undefined || !routeHandlers[route] ? fallback : routeHandlers[route]) !== null && _a !== undefined ? _a : [];
      });
    }
    branch(predicate, trueMiddleware, falseMiddleware) {
      return this.lazy(async (ctx) => await predicate(ctx) ? trueMiddleware : falseMiddleware);
    }
    errorBoundary(errorHandler, ...middleware) {
      const composer = new Composer(...middleware);
      const bound = flatten(composer);
      this.use(async (ctx, next) => {
        let nextCalled = false;
        const cont = () => (nextCalled = true, Promise.resolve());
        try {
          await bound(ctx, cont);
        } catch (err) {
          nextCalled = false;
          await errorHandler(new BotError(err, ctx), cont);
        }
        if (nextCalled)
          await next();
      });
      return composer;
    }
  }
  exports.Composer = Composer;
});

// node_modules/ms/index.js
var require_ms = __commonJS((exports, module) => {
  var s = 1000;
  var m = s * 60;
  var h = m * 60;
  var d = h * 24;
  var w = d * 7;
  var y = d * 365.25;
  module.exports = function(val, options) {
    options = options || {};
    var type = typeof val;
    if (type === "string" && val.length > 0) {
      return parse(val);
    } else if (type === "number" && isFinite(val)) {
      return options.long ? fmtLong(val) : fmtShort(val);
    }
    throw new Error("val is not a non-empty string or a valid number. val=" + JSON.stringify(val));
  };
  function parse(str) {
    str = String(str);
    if (str.length > 100) {
      return;
    }
    var match = /^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i.exec(str);
    if (!match) {
      return;
    }
    var n = parseFloat(match[1]);
    var type = (match[2] || "ms").toLowerCase();
    switch (type) {
      case "years":
      case "year":
      case "yrs":
      case "yr":
      case "y":
        return n * y;
      case "weeks":
      case "week":
      case "w":
        return n * w;
      case "days":
      case "day":
      case "d":
        return n * d;
      case "hours":
      case "hour":
      case "hrs":
      case "hr":
      case "h":
        return n * h;
      case "minutes":
      case "minute":
      case "mins":
      case "min":
      case "m":
        return n * m;
      case "seconds":
      case "second":
      case "secs":
      case "sec":
      case "s":
        return n * s;
      case "milliseconds":
      case "millisecond":
      case "msecs":
      case "msec":
      case "ms":
        return n;
      default:
        return;
    }
  }
  function fmtShort(ms) {
    var msAbs = Math.abs(ms);
    if (msAbs >= d) {
      return Math.round(ms / d) + "d";
    }
    if (msAbs >= h) {
      return Math.round(ms / h) + "h";
    }
    if (msAbs >= m) {
      return Math.round(ms / m) + "m";
    }
    if (msAbs >= s) {
      return Math.round(ms / s) + "s";
    }
    return ms + "ms";
  }
  function fmtLong(ms) {
    var msAbs = Math.abs(ms);
    if (msAbs >= d) {
      return plural(ms, msAbs, d, "day");
    }
    if (msAbs >= h) {
      return plural(ms, msAbs, h, "hour");
    }
    if (msAbs >= m) {
      return plural(ms, msAbs, m, "minute");
    }
    if (msAbs >= s) {
      return plural(ms, msAbs, s, "second");
    }
    return ms + " ms";
  }
  function plural(ms, msAbs, n, name) {
    var isPlural = msAbs >= n * 1.5;
    return Math.round(ms / n) + " " + name + (isPlural ? "s" : "");
  }
});

// node_modules/debug/src/common.js
var require_common = __commonJS((exports, module) => {
  function setup(env) {
    createDebug.debug = createDebug;
    createDebug.default = createDebug;
    createDebug.coerce = coerce;
    createDebug.disable = disable;
    createDebug.enable = enable;
    createDebug.enabled = enabled;
    createDebug.humanize = require_ms();
    createDebug.destroy = destroy;
    Object.keys(env).forEach((key) => {
      createDebug[key] = env[key];
    });
    createDebug.names = [];
    createDebug.skips = [];
    createDebug.formatters = {};
    function selectColor(namespace) {
      let hash = 0;
      for (let i = 0;i < namespace.length; i++) {
        hash = (hash << 5) - hash + namespace.charCodeAt(i);
        hash |= 0;
      }
      return createDebug.colors[Math.abs(hash) % createDebug.colors.length];
    }
    createDebug.selectColor = selectColor;
    function createDebug(namespace) {
      let prevTime;
      let enableOverride = null;
      let namespacesCache;
      let enabledCache;
      function debug(...args) {
        if (!debug.enabled) {
          return;
        }
        const self = debug;
        const curr = Number(new Date);
        const ms = curr - (prevTime || curr);
        self.diff = ms;
        self.prev = prevTime;
        self.curr = curr;
        prevTime = curr;
        args[0] = createDebug.coerce(args[0]);
        if (typeof args[0] !== "string") {
          args.unshift("%O");
        }
        let index = 0;
        args[0] = args[0].replace(/%([a-zA-Z%])/g, (match, format) => {
          if (match === "%%") {
            return "%";
          }
          index++;
          const formatter = createDebug.formatters[format];
          if (typeof formatter === "function") {
            const val = args[index];
            match = formatter.call(self, val);
            args.splice(index, 1);
            index--;
          }
          return match;
        });
        createDebug.formatArgs.call(self, args);
        const logFn = self.log || createDebug.log;
        logFn.apply(self, args);
      }
      debug.namespace = namespace;
      debug.useColors = createDebug.useColors();
      debug.color = createDebug.selectColor(namespace);
      debug.extend = extend;
      debug.destroy = createDebug.destroy;
      Object.defineProperty(debug, "enabled", {
        enumerable: true,
        configurable: false,
        get: () => {
          if (enableOverride !== null) {
            return enableOverride;
          }
          if (namespacesCache !== createDebug.namespaces) {
            namespacesCache = createDebug.namespaces;
            enabledCache = createDebug.enabled(namespace);
          }
          return enabledCache;
        },
        set: (v) => {
          enableOverride = v;
        }
      });
      if (typeof createDebug.init === "function") {
        createDebug.init(debug);
      }
      return debug;
    }
    function extend(namespace, delimiter) {
      const newDebug = createDebug(this.namespace + (typeof delimiter === "undefined" ? ":" : delimiter) + namespace);
      newDebug.log = this.log;
      return newDebug;
    }
    function enable(namespaces) {
      createDebug.save(namespaces);
      createDebug.namespaces = namespaces;
      createDebug.names = [];
      createDebug.skips = [];
      const split = (typeof namespaces === "string" ? namespaces : "").trim().replace(/\s+/g, ",").split(",").filter(Boolean);
      for (const ns of split) {
        if (ns[0] === "-") {
          createDebug.skips.push(ns.slice(1));
        } else {
          createDebug.names.push(ns);
        }
      }
    }
    function matchesTemplate(search, template) {
      let searchIndex = 0;
      let templateIndex = 0;
      let starIndex = -1;
      let matchIndex = 0;
      while (searchIndex < search.length) {
        if (templateIndex < template.length && (template[templateIndex] === search[searchIndex] || template[templateIndex] === "*")) {
          if (template[templateIndex] === "*") {
            starIndex = templateIndex;
            matchIndex = searchIndex;
            templateIndex++;
          } else {
            searchIndex++;
            templateIndex++;
          }
        } else if (starIndex !== -1) {
          templateIndex = starIndex + 1;
          matchIndex++;
          searchIndex = matchIndex;
        } else {
          return false;
        }
      }
      while (templateIndex < template.length && template[templateIndex] === "*") {
        templateIndex++;
      }
      return templateIndex === template.length;
    }
    function disable() {
      const namespaces = [
        ...createDebug.names,
        ...createDebug.skips.map((namespace) => "-" + namespace)
      ].join(",");
      createDebug.enable("");
      return namespaces;
    }
    function enabled(name) {
      for (const skip of createDebug.skips) {
        if (matchesTemplate(name, skip)) {
          return false;
        }
      }
      for (const ns of createDebug.names) {
        if (matchesTemplate(name, ns)) {
          return true;
        }
      }
      return false;
    }
    function coerce(val) {
      if (val instanceof Error) {
        return val.stack || val.message;
      }
      return val;
    }
    function destroy() {
      console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
    }
    createDebug.enable(createDebug.load());
    return createDebug;
  }
  module.exports = setup;
});

// node_modules/debug/src/browser.js
var require_browser = __commonJS((exports, module) => {
  exports.formatArgs = formatArgs;
  exports.save = save;
  exports.load = load;
  exports.useColors = useColors;
  exports.storage = localstorage();
  exports.destroy = (() => {
    let warned = false;
    return () => {
      if (!warned) {
        warned = true;
        console.warn("Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
      }
    };
  })();
  exports.colors = [
    "#0000CC",
    "#0000FF",
    "#0033CC",
    "#0033FF",
    "#0066CC",
    "#0066FF",
    "#0099CC",
    "#0099FF",
    "#00CC00",
    "#00CC33",
    "#00CC66",
    "#00CC99",
    "#00CCCC",
    "#00CCFF",
    "#3300CC",
    "#3300FF",
    "#3333CC",
    "#3333FF",
    "#3366CC",
    "#3366FF",
    "#3399CC",
    "#3399FF",
    "#33CC00",
    "#33CC33",
    "#33CC66",
    "#33CC99",
    "#33CCCC",
    "#33CCFF",
    "#6600CC",
    "#6600FF",
    "#6633CC",
    "#6633FF",
    "#66CC00",
    "#66CC33",
    "#9900CC",
    "#9900FF",
    "#9933CC",
    "#9933FF",
    "#99CC00",
    "#99CC33",
    "#CC0000",
    "#CC0033",
    "#CC0066",
    "#CC0099",
    "#CC00CC",
    "#CC00FF",
    "#CC3300",
    "#CC3333",
    "#CC3366",
    "#CC3399",
    "#CC33CC",
    "#CC33FF",
    "#CC6600",
    "#CC6633",
    "#CC9900",
    "#CC9933",
    "#CCCC00",
    "#CCCC33",
    "#FF0000",
    "#FF0033",
    "#FF0066",
    "#FF0099",
    "#FF00CC",
    "#FF00FF",
    "#FF3300",
    "#FF3333",
    "#FF3366",
    "#FF3399",
    "#FF33CC",
    "#FF33FF",
    "#FF6600",
    "#FF6633",
    "#FF9900",
    "#FF9933",
    "#FFCC00",
    "#FFCC33"
  ];
  function useColors() {
    if (typeof window !== "undefined" && window.process && (window.process.type === "renderer" || window.process.__nwjs)) {
      return true;
    }
    if (typeof navigator !== "undefined" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/(edge|trident)\/(\d+)/)) {
      return false;
    }
    let m;
    return typeof document !== "undefined" && document.documentElement && document.documentElement.style && document.documentElement.style.WebkitAppearance || typeof window !== "undefined" && window.console && (window.console.firebug || window.console.exception && window.console.table) || typeof navigator !== "undefined" && navigator.userAgent && (m = navigator.userAgent.toLowerCase().match(/firefox\/(\d+)/)) && parseInt(m[1], 10) >= 31 || typeof navigator !== "undefined" && navigator.userAgent && navigator.userAgent.toLowerCase().match(/applewebkit\/(\d+)/);
  }
  function formatArgs(args) {
    args[0] = (this.useColors ? "%c" : "") + this.namespace + (this.useColors ? " %c" : " ") + args[0] + (this.useColors ? "%c " : " ") + "+" + module.exports.humanize(this.diff);
    if (!this.useColors) {
      return;
    }
    const c = "color: " + this.color;
    args.splice(1, 0, c, "color: inherit");
    let index = 0;
    let lastC = 0;
    args[0].replace(/%[a-zA-Z%]/g, (match) => {
      if (match === "%%") {
        return;
      }
      index++;
      if (match === "%c") {
        lastC = index;
      }
    });
    args.splice(lastC, 0, c);
  }
  exports.log = console.debug || console.log || (() => {});
  function save(namespaces) {
    try {
      if (namespaces) {
        exports.storage.setItem("debug", namespaces);
      } else {
        exports.storage.removeItem("debug");
      }
    } catch (error) {}
  }
  function load() {
    let r;
    try {
      r = exports.storage.getItem("debug") || exports.storage.getItem("DEBUG");
    } catch (error) {}
    if (!r && typeof process !== "undefined" && "env" in process) {
      r = process.env.DEBUG;
    }
    return r;
  }
  function localstorage() {
    try {
      return localStorage;
    } catch (error) {}
  }
  module.exports = require_common()(exports);
  var { formatters } = module.exports;
  formatters.j = function(v) {
    try {
      return JSON.stringify(v);
    } catch (error) {
      return "[UnexpectedJSONParseError]: " + error.message;
    }
  };
});

// node_modules/debug/src/node.js
var require_node = __commonJS((exports, module) => {
  var tty = __require("tty");
  var util = __require("util");
  exports.init = init;
  exports.log = log;
  exports.formatArgs = formatArgs;
  exports.save = save;
  exports.load = load;
  exports.useColors = useColors;
  exports.destroy = util.deprecate(() => {}, "Instance method `debug.destroy()` is deprecated and no longer does anything. It will be removed in the next major version of `debug`.");
  exports.colors = [6, 2, 3, 4, 5, 1];
  try {
    const supportsColor = (()=>{throw new Error("Cannot require module "+"supports-color");})();
    if (supportsColor && (supportsColor.stderr || supportsColor).level >= 2) {
      exports.colors = [
        20,
        21,
        26,
        27,
        32,
        33,
        38,
        39,
        40,
        41,
        42,
        43,
        44,
        45,
        56,
        57,
        62,
        63,
        68,
        69,
        74,
        75,
        76,
        77,
        78,
        79,
        80,
        81,
        92,
        93,
        98,
        99,
        112,
        113,
        128,
        129,
        134,
        135,
        148,
        149,
        160,
        161,
        162,
        163,
        164,
        165,
        166,
        167,
        168,
        169,
        170,
        171,
        172,
        173,
        178,
        179,
        184,
        185,
        196,
        197,
        198,
        199,
        200,
        201,
        202,
        203,
        204,
        205,
        206,
        207,
        208,
        209,
        214,
        215,
        220,
        221
      ];
    }
  } catch (error) {}
  exports.inspectOpts = Object.keys(process.env).filter((key) => {
    return /^debug_/i.test(key);
  }).reduce((obj, key) => {
    const prop = key.substring(6).toLowerCase().replace(/_([a-z])/g, (_, k) => {
      return k.toUpperCase();
    });
    let val = process.env[key];
    if (/^(yes|on|true|enabled)$/i.test(val)) {
      val = true;
    } else if (/^(no|off|false|disabled)$/i.test(val)) {
      val = false;
    } else if (val === "null") {
      val = null;
    } else {
      val = Number(val);
    }
    obj[prop] = val;
    return obj;
  }, {});
  function useColors() {
    return "colors" in exports.inspectOpts ? Boolean(exports.inspectOpts.colors) : tty.isatty(process.stderr.fd);
  }
  function formatArgs(args) {
    const { namespace: name, useColors: useColors2 } = this;
    if (useColors2) {
      const c = this.color;
      const colorCode = "\x1B[3" + (c < 8 ? c : "8;5;" + c);
      const prefix = `  ${colorCode};1m${name} \x1B[0m`;
      args[0] = prefix + args[0].split(`
`).join(`
` + prefix);
      args.push(colorCode + "m+" + module.exports.humanize(this.diff) + "\x1B[0m");
    } else {
      args[0] = getDate() + name + " " + args[0];
    }
  }
  function getDate() {
    if (exports.inspectOpts.hideDate) {
      return "";
    }
    return new Date().toISOString() + " ";
  }
  function log(...args) {
    return process.stderr.write(util.formatWithOptions(exports.inspectOpts, ...args) + `
`);
  }
  function save(namespaces) {
    if (namespaces) {
      process.env.DEBUG = namespaces;
    } else {
      delete process.env.DEBUG;
    }
  }
  function load() {
    return process.env.DEBUG;
  }
  function init(debug) {
    debug.inspectOpts = {};
    const keys = Object.keys(exports.inspectOpts);
    for (let i = 0;i < keys.length; i++) {
      debug.inspectOpts[keys[i]] = exports.inspectOpts[keys[i]];
    }
  }
  module.exports = require_common()(exports);
  var { formatters } = module.exports;
  formatters.o = function(v) {
    this.inspectOpts.colors = this.useColors;
    return util.inspect(v, this.inspectOpts).split(`
`).map((str) => str.trim()).join(" ");
  };
  formatters.O = function(v) {
    this.inspectOpts.colors = this.useColors;
    return util.inspect(v, this.inspectOpts);
  };
});

// node_modules/debug/src/index.js
var require_src = __commonJS((exports, module) => {
  if (typeof process === "undefined" || process.type === "renderer" || false || process.__nwjs) {
    module.exports = require_browser();
  } else {
    module.exports = require_node();
  }
});

// node_modules/grammy/out/platform.node.js
var require_platform_node = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.defaultAdapter = exports.itrToStream = exports.debug = undefined;
  exports.baseFetchConfig = baseFetchConfig;
  var http_1 = __require("http");
  var https_1 = __require("https");
  var stream_1 = __require("stream");
  var debug_1 = require_src();
  Object.defineProperty(exports, "debug", { enumerable: true, get: function() {
    return debug_1.debug;
  } });
  var itrToStream = (itr) => stream_1.Readable.from(itr, { objectMode: false });
  exports.itrToStream = itrToStream;
  var httpAgents = new Map;
  var httpsAgents = new Map;
  function getCached(map, key, otherwise) {
    let value = map.get(key);
    if (value === undefined) {
      value = otherwise();
      map.set(key, value);
    }
    return value;
  }
  function baseFetchConfig(apiRoot) {
    if (apiRoot.startsWith("https:")) {
      return {
        compress: true,
        agent: getCached(httpsAgents, apiRoot, () => new https_1.Agent({ keepAlive: true }))
      };
    } else if (apiRoot.startsWith("http:")) {
      return {
        agent: getCached(httpAgents, apiRoot, () => new http_1.Agent({ keepAlive: true }))
      };
    } else
      return {};
  }
  exports.defaultAdapter = "express";
});

// node_modules/grammy/out/core/error.js
var require_error = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.HttpError = exports.GrammyError = undefined;
  exports.toGrammyError = toGrammyError;
  exports.toHttpError = toHttpError;
  var platform_node_js_1 = require_platform_node();
  var debug = (0, platform_node_js_1.debug)("grammy:warn");

  class GrammyError extends Error {
    constructor(message, err, method, payload) {
      var _a;
      super(`${message} (${err.error_code}: ${err.description})`);
      this.method = method;
      this.payload = payload;
      this.ok = false;
      this.name = "GrammyError";
      this.error_code = err.error_code;
      this.description = err.description;
      this.parameters = (_a = err.parameters) !== null && _a !== undefined ? _a : {};
    }
  }
  exports.GrammyError = GrammyError;
  function toGrammyError(err, method, payload) {
    switch (err.error_code) {
      case 401:
        debug("Error 401 means that your bot token is wrong, talk to https://t.me/BotFather to check it.");
        break;
      case 409:
        debug("Error 409 means that you are running your bot several times on long polling. Consider revoking the bot token if you believe that no other instance is running.");
        break;
    }
    return new GrammyError(`Call to '${method}' failed!`, err, method, payload);
  }

  class HttpError extends Error {
    constructor(message, error) {
      super(message);
      this.error = error;
      this.name = "HttpError";
    }
  }
  exports.HttpError = HttpError;
  function isTelegramError(err) {
    return typeof err === "object" && err !== null && "status" in err && "statusText" in err;
  }
  function toHttpError(method, sensitiveLogs, err) {
    let msg = `Network request for '${method}' failed!`;
    if (isTelegramError(err))
      msg += ` (${err.status}: ${err.statusText})`;
    if (sensitiveLogs && err instanceof Error)
      msg += ` ${err.message}`;
    return new HttpError(msg, err);
  }
});

// node_modules/@grammyjs/types/mod.js
var exports_mod = {};

// node_modules/grammy/out/types.node.js
var require_types_node = __commonJS((exports) => {
  var __createBinding = exports && exports.__createBinding || (Object.create ? function(o, m, k, k2) {
    if (k2 === undefined)
      k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() {
        return m[k];
      } };
    }
    Object.defineProperty(o, k2, desc);
  } : function(o, m, k, k2) {
    if (k2 === undefined)
      k2 = k;
    o[k2] = m[k];
  });
  var __exportStar = exports && exports.__exportStar || function(m, exports2) {
    for (var p in m)
      if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p))
        __createBinding(exports2, m, p);
  };
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.InputFile = undefined;
  var fs_1 = __require("fs");
  var node_fetch_1 = __require("node-fetch");
  var path_1 = __require("path");
  var platform_node_1 = require_platform_node();
  var debug = (0, platform_node_1.debug)("grammy:warn");
  __exportStar(__toCommonJS(exports_mod), exports);

  class InputFile {
    constructor(file, filename) {
      this.consumed = false;
      this.fileData = file;
      filename !== null && filename !== undefined || (filename = this.guessFilename(file));
      this.filename = filename;
      if (typeof file === "string" && (file.startsWith("http:") || file.startsWith("https:"))) {
        debug(`InputFile received the local file path '${file}' that looks like a URL. Is this a mistake?`);
      }
    }
    guessFilename(file) {
      if (typeof file === "string")
        return (0, path_1.basename)(file);
      if ("url" in file)
        return (0, path_1.basename)(file.url);
      if (!(file instanceof URL))
        return;
      if (file.pathname !== "/") {
        const filename = (0, path_1.basename)(file.pathname);
        if (filename)
          return filename;
      }
      return (0, path_1.basename)(file.hostname);
    }
    async toRaw() {
      if (this.consumed) {
        throw new Error("Cannot reuse InputFile data source!");
      }
      const data = this.fileData;
      if (typeof data === "string")
        return (0, fs_1.createReadStream)(data);
      if (data instanceof URL) {
        return data.protocol === "file" ? (0, fs_1.createReadStream)(data.pathname) : fetchFile(data);
      }
      if ("url" in data)
        return fetchFile(data.url);
      if (data instanceof Uint8Array)
        return data;
      if (typeof data === "function") {
        return new InputFile(await data()).toRaw();
      }
      this.consumed = true;
      return data;
    }
    toJSON() {
      throw new Error("InputFile instances must be sent via grammY");
    }
  }
  exports.InputFile = InputFile;
  async function* fetchFile(url) {
    const { body } = await (0, node_fetch_1.default)(url);
    for await (const chunk of body) {
      if (typeof chunk === "string") {
        throw new Error(`Could not transfer file, received string data instead of bytes from '${url}'`);
      }
      yield chunk;
    }
  }
});

// node_modules/grammy/out/types.js
var require_types = __commonJS((exports) => {
  var __createBinding = exports && exports.__createBinding || (Object.create ? function(o, m, k, k2) {
    if (k2 === undefined)
      k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() {
        return m[k];
      } };
    }
    Object.defineProperty(o, k2, desc);
  } : function(o, m, k, k2) {
    if (k2 === undefined)
      k2 = k;
    o[k2] = m[k];
  });
  var __exportStar = exports && exports.__exportStar || function(m, exports2) {
    for (var p in m)
      if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p))
        __createBinding(exports2, m, p);
  };
  Object.defineProperty(exports, "__esModule", { value: true });
  __exportStar(require_types_node(), exports);
});

// node_modules/grammy/out/core/payload.js
var require_payload = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.requiresFormDataUpload = requiresFormDataUpload;
  exports.createJsonPayload = createJsonPayload;
  exports.createFormDataPayload = createFormDataPayload;
  var platform_node_js_1 = require_platform_node();
  var types_js_1 = require_types();
  function requiresFormDataUpload(payload) {
    return payload instanceof types_js_1.InputFile || typeof payload === "object" && payload !== null && Object.values(payload).some((v) => Array.isArray(v) ? v.some(requiresFormDataUpload) : v instanceof types_js_1.InputFile || requiresFormDataUpload(v));
  }
  function str(value) {
    return JSON.stringify(value, (_, v) => v !== null && v !== undefined ? v : undefined);
  }
  function createJsonPayload(payload) {
    return {
      method: "POST",
      headers: {
        "content-type": "application/json",
        connection: "keep-alive"
      },
      body: str(payload)
    };
  }
  async function* protectItr(itr, onError) {
    try {
      yield* itr;
    } catch (err) {
      onError(err);
    }
  }
  function createFormDataPayload(payload, onError) {
    const boundary = createBoundary();
    const itr = payloadToMultipartItr(payload, boundary);
    const safeItr = protectItr(itr, onError);
    const stream = (0, platform_node_js_1.itrToStream)(safeItr);
    return {
      method: "POST",
      headers: {
        "content-type": `multipart/form-data; boundary=${boundary}`,
        connection: "keep-alive"
      },
      body: stream
    };
  }
  function createBoundary() {
    return "----------" + randomId(32);
  }
  function randomId(length = 16) {
    return Array.from(Array(length)).map(() => Math.random().toString(36)[2] || 0).join("");
  }
  var enc = new TextEncoder;
  async function* payloadToMultipartItr(payload, boundary) {
    const files = collectFiles(payload);
    yield enc.encode(`--${boundary}\r
`);
    const separator = enc.encode(`\r
--${boundary}\r
`);
    let first = true;
    for (const [key, value] of Object.entries(payload)) {
      if (value == null)
        continue;
      if (!first)
        yield separator;
      yield valuePart(key, value instanceof types_js_1.InputFile ? value.toJSON() : typeof value === "object" ? str(value) : value);
      first = false;
    }
    for (const { id, origin, file } of files) {
      if (!first)
        yield separator;
      yield* filePart(id, origin, file);
      first = false;
    }
    yield enc.encode(`\r
--${boundary}--\r
`);
  }
  function collectFiles(value) {
    if (typeof value !== "object" || value === null)
      return [];
    return Object.entries(value).flatMap(([k, v]) => {
      if (Array.isArray(v))
        return v.flatMap((p) => collectFiles(p));
      else if (v instanceof types_js_1.InputFile) {
        const id = randomId();
        Object.assign(v, { toJSON: () => `attach://${id}` });
        const origin = k === "media" && "type" in value && typeof value.type === "string" ? value.type : k;
        return { id, origin, file: v };
      } else
        return collectFiles(v);
    });
  }
  function valuePart(key, value) {
    return enc.encode(`content-disposition:form-data;name="${key}"\r
\r
${value}`);
  }
  async function* filePart(id, origin, input) {
    const filename = input.filename || `${origin}.${getExt(origin)}`;
    if (filename.includes("\r") || filename.includes(`
`)) {
      throw new Error(`File paths cannot contain carriage-return (\\r) or newline (\\n) characters! Filename for property '${origin}' was:
"""
${filename}
"""`);
    }
    yield enc.encode(`content-disposition:form-data;name="${id}";filename=${filename}\r
content-type:application/octet-stream\r
\r
`);
    const data = await input.toRaw();
    if (data instanceof Uint8Array)
      yield data;
    else
      yield* data;
  }
  function getExt(key) {
    switch (key) {
      case "certificate":
        return "pem";
      case "photo":
      case "thumbnail":
        return "jpg";
      case "voice":
        return "ogg";
      case "audio":
        return "mp3";
      case "animation":
      case "video":
      case "video_note":
        return "mp4";
      case "sticker":
        return "webp";
      default:
        return "dat";
    }
  }
});

// node_modules/grammy/out/shim.node.js
var require_shim_node = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.fetch = exports.AbortController = undefined;
  var abort_controller_1 = __require("abort-controller");
  Object.defineProperty(exports, "AbortController", { enumerable: true, get: function() {
    return abort_controller_1.AbortController;
  } });
  var node_fetch_1 = __require("node-fetch");
  Object.defineProperty(exports, "fetch", { enumerable: true, get: function() {
    return node_fetch_1.default;
  } });
});

// node_modules/grammy/out/core/client.js
var require_client = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.createRawApi = createRawApi;
  var platform_node_js_1 = require_platform_node();
  var error_js_1 = require_error();
  var payload_js_1 = require_payload();
  var debug = (0, platform_node_js_1.debug)("grammy:core");
  function concatTransformer(prev, trans) {
    return (method, payload, signal) => trans(prev, method, payload, signal);
  }

  class ApiClient {
    constructor(token, options = {}, webhookReplyEnvelope = {}) {
      var _a, _b, _c, _d, _e, _f;
      this.token = token;
      this.webhookReplyEnvelope = webhookReplyEnvelope;
      this.hasUsedWebhookReply = false;
      this.installedTransformers = [];
      this.call = async (method, p, signal) => {
        const payload = p !== null && p !== undefined ? p : {};
        debug(`Calling ${method}`);
        if (signal !== undefined)
          validateSignal(method, payload, signal);
        const opts = this.options;
        const formDataRequired = (0, payload_js_1.requiresFormDataUpload)(payload);
        if (this.webhookReplyEnvelope.send !== undefined && !this.hasUsedWebhookReply && !formDataRequired && opts.canUseWebhookReply(method)) {
          this.hasUsedWebhookReply = true;
          const config2 = (0, payload_js_1.createJsonPayload)({ ...payload, method });
          await this.webhookReplyEnvelope.send(config2.body);
          return { ok: true, result: true };
        }
        const controller = createAbortControllerFromSignal(signal);
        const timeout = createTimeout(controller, opts.timeoutSeconds, method);
        const streamErr = createStreamError(controller);
        const url = opts.buildUrl(opts.apiRoot, this.token, method, opts.environment);
        const config = formDataRequired ? (0, payload_js_1.createFormDataPayload)(payload, (err) => streamErr.catch(err)) : (0, payload_js_1.createJsonPayload)(payload);
        const sig = controller.signal;
        const options2 = { ...opts.baseFetchConfig, signal: sig, ...config };
        const successPromise = this.fetch(url, options2).then((res) => res.json());
        const operations = [successPromise, streamErr.promise, timeout.promise];
        try {
          return await Promise.race(operations);
        } catch (error) {
          throw (0, error_js_1.toHttpError)(method, opts.sensitiveLogs, error);
        } finally {
          if (timeout.handle !== undefined)
            clearTimeout(timeout.handle);
        }
      };
      const apiRoot = (_a = options.apiRoot) !== null && _a !== undefined ? _a : "https://api.telegram.org";
      const environment = (_b = options.environment) !== null && _b !== undefined ? _b : "prod";
      const { fetch: customFetch } = options;
      const fetchFn = customFetch !== null && customFetch !== undefined ? customFetch : shim_node_js_1.fetch;
      this.options = {
        apiRoot,
        environment,
        buildUrl: (_c = options.buildUrl) !== null && _c !== undefined ? _c : defaultBuildUrl,
        timeoutSeconds: (_d = options.timeoutSeconds) !== null && _d !== undefined ? _d : 500,
        baseFetchConfig: {
          ...(0, platform_node_js_1.baseFetchConfig)(apiRoot),
          ...options.baseFetchConfig
        },
        canUseWebhookReply: (_e = options.canUseWebhookReply) !== null && _e !== undefined ? _e : () => false,
        sensitiveLogs: (_f = options.sensitiveLogs) !== null && _f !== undefined ? _f : false,
        fetch: (...args) => fetchFn(...args)
      };
      this.fetch = this.options.fetch;
      if (this.options.apiRoot.endsWith("/")) {
        throw new Error(`Remove the trailing '/' from the 'apiRoot' option (use '${this.options.apiRoot.substring(0, this.options.apiRoot.length - 1)}' instead of '${this.options.apiRoot}')`);
      }
    }
    use(...transformers) {
      this.call = transformers.reduce(concatTransformer, this.call);
      this.installedTransformers.push(...transformers);
      return this;
    }
    async callApi(method, payload, signal) {
      const data = await this.call(method, payload, signal);
      if (data.ok)
        return data.result;
      else
        throw (0, error_js_1.toGrammyError)(data, method, payload);
    }
  }
  function createRawApi(token, options, webhookReplyEnvelope) {
    const client = new ApiClient(token, options, webhookReplyEnvelope);
    const proxyHandler = {
      get(_, m) {
        return m === "toJSON" ? "__internal" : m === "getMe" || m === "getWebhookInfo" || m === "getForumTopicIconStickers" || m === "getAvailableGifts" || m === "logOut" || m === "close" || m === "getMyStarBalance" || m === "removeMyProfilePhoto" ? client.callApi.bind(client, m, {}) : client.callApi.bind(client, m);
      },
      ...proxyMethods
    };
    const raw = new Proxy({}, proxyHandler);
    const installedTransformers = client.installedTransformers;
    const api = {
      raw,
      installedTransformers,
      use: (...t) => {
        client.use(...t);
        return api;
      }
    };
    return api;
  }
  var defaultBuildUrl = (root, token, method, env) => {
    const prefix = env === "test" ? "test/" : "";
    return `${root}/bot${token}/${prefix}${method}`;
  };
  var proxyMethods = {
    set() {
      return false;
    },
    defineProperty() {
      return false;
    },
    deleteProperty() {
      return false;
    },
    ownKeys() {
      return [];
    }
  };
  function createTimeout(controller, seconds, method) {
    let handle = undefined;
    const promise = new Promise((_, reject) => {
      handle = setTimeout(() => {
        const msg = `Request to '${method}' timed out after ${seconds} seconds`;
        reject(new Error(msg));
        controller.abort();
      }, 1000 * seconds);
    });
    return { promise, handle };
  }
  function createStreamError(abortController) {
    let onError = (err) => {
      throw err;
    };
    const promise = new Promise((_, reject) => {
      onError = (err) => {
        reject(err);
        abortController.abort();
      };
    });
    return { promise, catch: onError };
  }
  function createAbortControllerFromSignal(signal) {
    const abortController = new shim_node_js_1.AbortController;
    if (signal === undefined)
      return abortController;
    const sig = signal;
    function abort() {
      abortController.abort();
      sig.removeEventListener("abort", abort);
    }
    if (sig.aborted)
      abort();
    else
      sig.addEventListener("abort", abort);
    return { abort, signal: abortController.signal };
  }
  function validateSignal(method, payload, signal) {
    if (typeof (signal === null || signal === undefined ? undefined : signal.addEventListener) === "function") {
      return;
    }
    let payload0 = JSON.stringify(payload);
    if (payload0.length > 20) {
      payload0 = payload0.substring(0, 16) + " ...";
    }
    let payload1 = JSON.stringify(signal);
    if (payload1.length > 20) {
      payload1 = payload1.substring(0, 16) + " ...";
    }
    throw new Error(`Incorrect abort signal instance found! You passed two payloads to '${method}' but you should merge the second one containing '${payload1}' into the first one containing '${payload0}'! If you are using context shortcuts, you may want to use a method on 'ctx.api' instead.

If you want to prevent such mistakes in the future, consider using TypeScript. https://www.typescriptlang.org/`);
  }
  var shim_node_js_1 = require_shim_node();
});

// node_modules/grammy/out/core/api.js
var require_api = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.Api = undefined;
  var client_js_1 = require_client();

  class Api {
    constructor(token, options, webhookReplyEnvelope) {
      this.token = token;
      this.options = options;
      const { raw, use, installedTransformers } = (0, client_js_1.createRawApi)(token, options, webhookReplyEnvelope);
      this.raw = raw;
      this.config = {
        use,
        installedTransformers: () => installedTransformers.slice()
      };
    }
    getUpdates(other, signal) {
      return this.raw.getUpdates({ ...other }, signal);
    }
    setWebhook(url, other, signal) {
      return this.raw.setWebhook({ url, ...other }, signal);
    }
    deleteWebhook(other, signal) {
      return this.raw.deleteWebhook({ ...other }, signal);
    }
    getWebhookInfo(signal) {
      return this.raw.getWebhookInfo(signal);
    }
    getMe(signal) {
      return this.raw.getMe(signal);
    }
    logOut(signal) {
      return this.raw.logOut(signal);
    }
    close(signal) {
      return this.raw.close(signal);
    }
    sendMessage(chat_id, text, other, signal) {
      return this.raw.sendMessage({ chat_id, text, ...other }, signal);
    }
    sendMessageDraft(chat_id, draft_id, text, other, signal) {
      return this.raw.sendMessageDraft({ chat_id, draft_id, text, ...other }, signal);
    }
    forwardMessage(chat_id, from_chat_id, message_id, other, signal) {
      return this.raw.forwardMessage({ chat_id, from_chat_id, message_id, ...other }, signal);
    }
    forwardMessages(chat_id, from_chat_id, message_ids, other, signal) {
      return this.raw.forwardMessages({
        chat_id,
        from_chat_id,
        message_ids,
        ...other
      }, signal);
    }
    copyMessage(chat_id, from_chat_id, message_id, other, signal) {
      return this.raw.copyMessage({ chat_id, from_chat_id, message_id, ...other }, signal);
    }
    copyMessages(chat_id, from_chat_id, message_ids, other, signal) {
      return this.raw.copyMessages({
        chat_id,
        from_chat_id,
        message_ids,
        ...other
      }, signal);
    }
    sendPhoto(chat_id, photo, other, signal) {
      return this.raw.sendPhoto({ chat_id, photo, ...other }, signal);
    }
    sendAudio(chat_id, audio, other, signal) {
      return this.raw.sendAudio({ chat_id, audio, ...other }, signal);
    }
    sendDocument(chat_id, document2, other, signal) {
      return this.raw.sendDocument({ chat_id, document: document2, ...other }, signal);
    }
    sendVideo(chat_id, video, other, signal) {
      return this.raw.sendVideo({ chat_id, video, ...other }, signal);
    }
    sendAnimation(chat_id, animation, other, signal) {
      return this.raw.sendAnimation({ chat_id, animation, ...other }, signal);
    }
    sendVoice(chat_id, voice, other, signal) {
      return this.raw.sendVoice({ chat_id, voice, ...other }, signal);
    }
    sendVideoNote(chat_id, video_note, other, signal) {
      return this.raw.sendVideoNote({ chat_id, video_note, ...other }, signal);
    }
    sendMediaGroup(chat_id, media, other, signal) {
      return this.raw.sendMediaGroup({ chat_id, media, ...other }, signal);
    }
    sendLocation(chat_id, latitude, longitude, other, signal) {
      return this.raw.sendLocation({ chat_id, latitude, longitude, ...other }, signal);
    }
    editMessageLiveLocation(chat_id, message_id, latitude, longitude, other, signal) {
      return this.raw.editMessageLiveLocation({ chat_id, message_id, latitude, longitude, ...other }, signal);
    }
    editMessageLiveLocationInline(inline_message_id, latitude, longitude, other, signal) {
      return this.raw.editMessageLiveLocation({ inline_message_id, latitude, longitude, ...other }, signal);
    }
    stopMessageLiveLocation(chat_id, message_id, other, signal) {
      return this.raw.stopMessageLiveLocation({ chat_id, message_id, ...other }, signal);
    }
    stopMessageLiveLocationInline(inline_message_id, other, signal) {
      return this.raw.stopMessageLiveLocation({ inline_message_id, ...other }, signal);
    }
    sendPaidMedia(chat_id, star_count, media, other, signal) {
      return this.raw.sendPaidMedia({ chat_id, star_count, media, ...other }, signal);
    }
    sendVenue(chat_id, latitude, longitude, title, address, other, signal) {
      return this.raw.sendVenue({ chat_id, latitude, longitude, title, address, ...other }, signal);
    }
    sendContact(chat_id, phone_number, first_name, other, signal) {
      return this.raw.sendContact({ chat_id, phone_number, first_name, ...other }, signal);
    }
    sendPoll(chat_id, question, options, other, signal) {
      const opts = options.map((o) => typeof o === "string" ? { text: o } : o);
      return this.raw.sendPoll({ chat_id, question, options: opts, ...other }, signal);
    }
    sendChecklist(business_connection_id, chat_id, checklist, other, signal) {
      return this.raw.sendChecklist({
        business_connection_id,
        chat_id,
        checklist,
        ...other
      }, signal);
    }
    editMessageChecklist(business_connection_id, chat_id, message_id, checklist, other, signal) {
      return this.raw.editMessageChecklist({
        business_connection_id,
        chat_id,
        message_id,
        checklist,
        ...other
      }, signal);
    }
    sendDice(chat_id, emoji, other, signal) {
      return this.raw.sendDice({ chat_id, emoji, ...other }, signal);
    }
    setMessageReaction(chat_id, message_id, reaction, other, signal) {
      return this.raw.setMessageReaction({
        chat_id,
        message_id,
        reaction,
        ...other
      }, signal);
    }
    sendChatAction(chat_id, action, other, signal) {
      return this.raw.sendChatAction({ chat_id, action, ...other }, signal);
    }
    getUserProfilePhotos(user_id, other, signal) {
      return this.raw.getUserProfilePhotos({ user_id, ...other }, signal);
    }
    getUserProfileAudios(user_id, other, signal) {
      return this.raw.getUserProfileAudios({ user_id, ...other }, signal);
    }
    setUserEmojiStatus(user_id, other, signal) {
      return this.raw.setUserEmojiStatus({ user_id, ...other }, signal);
    }
    getUserChatBoosts(chat_id, user_id, signal) {
      return this.raw.getUserChatBoosts({ chat_id, user_id }, signal);
    }
    getUserGifts(user_id, other, signal) {
      return this.raw.getUserGifts({ user_id, ...other }, signal);
    }
    getChatGifts(chat_id, other, signal) {
      return this.raw.getChatGifts({ chat_id, ...other }, signal);
    }
    getBusinessConnection(business_connection_id, signal) {
      return this.raw.getBusinessConnection({ business_connection_id }, signal);
    }
    getFile(file_id, signal) {
      return this.raw.getFile({ file_id }, signal);
    }
    kickChatMember(...args) {
      return this.banChatMember(...args);
    }
    banChatMember(chat_id, user_id, other, signal) {
      return this.raw.banChatMember({ chat_id, user_id, ...other }, signal);
    }
    unbanChatMember(chat_id, user_id, other, signal) {
      return this.raw.unbanChatMember({ chat_id, user_id, ...other }, signal);
    }
    restrictChatMember(chat_id, user_id, permissions, other, signal) {
      return this.raw.restrictChatMember({ chat_id, user_id, permissions, ...other }, signal);
    }
    promoteChatMember(chat_id, user_id, other, signal) {
      return this.raw.promoteChatMember({ chat_id, user_id, ...other }, signal);
    }
    setChatAdministratorCustomTitle(chat_id, user_id, custom_title, signal) {
      return this.raw.setChatAdministratorCustomTitle({ chat_id, user_id, custom_title }, signal);
    }
    setChatMemberTag(chat_id, user_id, tag, signal) {
      return this.raw.setChatMemberTag({ chat_id, user_id, tag }, signal);
    }
    banChatSenderChat(chat_id, sender_chat_id, signal) {
      return this.raw.banChatSenderChat({ chat_id, sender_chat_id }, signal);
    }
    unbanChatSenderChat(chat_id, sender_chat_id, signal) {
      return this.raw.unbanChatSenderChat({ chat_id, sender_chat_id }, signal);
    }
    setChatPermissions(chat_id, permissions, other, signal) {
      return this.raw.setChatPermissions({ chat_id, permissions, ...other }, signal);
    }
    exportChatInviteLink(chat_id, signal) {
      return this.raw.exportChatInviteLink({ chat_id }, signal);
    }
    createChatInviteLink(chat_id, other, signal) {
      return this.raw.createChatInviteLink({ chat_id, ...other }, signal);
    }
    editChatInviteLink(chat_id, invite_link, other, signal) {
      return this.raw.editChatInviteLink({ chat_id, invite_link, ...other }, signal);
    }
    createChatSubscriptionInviteLink(chat_id, subscription_period, subscription_price, other, signal) {
      return this.raw.createChatSubscriptionInviteLink({ chat_id, subscription_period, subscription_price, ...other }, signal);
    }
    editChatSubscriptionInviteLink(chat_id, invite_link, other, signal) {
      return this.raw.editChatSubscriptionInviteLink({ chat_id, invite_link, ...other }, signal);
    }
    revokeChatInviteLink(chat_id, invite_link, signal) {
      return this.raw.revokeChatInviteLink({ chat_id, invite_link }, signal);
    }
    approveChatJoinRequest(chat_id, user_id, signal) {
      return this.raw.approveChatJoinRequest({ chat_id, user_id }, signal);
    }
    declineChatJoinRequest(chat_id, user_id, signal) {
      return this.raw.declineChatJoinRequest({ chat_id, user_id }, signal);
    }
    approveSuggestedPost(chat_id, message_id, other, signal) {
      return this.raw.approveSuggestedPost({ chat_id, message_id, ...other }, signal);
    }
    declineSuggestedPost(chat_id, message_id, other, signal) {
      return this.raw.declineSuggestedPost({ chat_id, message_id, ...other }, signal);
    }
    setChatPhoto(chat_id, photo, signal) {
      return this.raw.setChatPhoto({ chat_id, photo }, signal);
    }
    deleteChatPhoto(chat_id, signal) {
      return this.raw.deleteChatPhoto({ chat_id }, signal);
    }
    setChatTitle(chat_id, title, signal) {
      return this.raw.setChatTitle({ chat_id, title }, signal);
    }
    setChatDescription(chat_id, description, signal) {
      return this.raw.setChatDescription({ chat_id, description }, signal);
    }
    pinChatMessage(chat_id, message_id, other, signal) {
      return this.raw.pinChatMessage({ chat_id, message_id, ...other }, signal);
    }
    unpinChatMessage(chat_id, message_id, other, signal) {
      return this.raw.unpinChatMessage({ chat_id, message_id, ...other }, signal);
    }
    unpinAllChatMessages(chat_id, signal) {
      return this.raw.unpinAllChatMessages({ chat_id }, signal);
    }
    leaveChat(chat_id, signal) {
      return this.raw.leaveChat({ chat_id }, signal);
    }
    getChat(chat_id, signal) {
      return this.raw.getChat({ chat_id }, signal);
    }
    getChatAdministrators(chat_id, signal) {
      return this.raw.getChatAdministrators({ chat_id }, signal);
    }
    getChatMembersCount(...args) {
      return this.getChatMemberCount(...args);
    }
    getChatMemberCount(chat_id, signal) {
      return this.raw.getChatMemberCount({ chat_id }, signal);
    }
    getChatMember(chat_id, user_id, signal) {
      return this.raw.getChatMember({ chat_id, user_id }, signal);
    }
    setChatStickerSet(chat_id, sticker_set_name, signal) {
      return this.raw.setChatStickerSet({ chat_id, sticker_set_name }, signal);
    }
    deleteChatStickerSet(chat_id, signal) {
      return this.raw.deleteChatStickerSet({ chat_id }, signal);
    }
    getForumTopicIconStickers(signal) {
      return this.raw.getForumTopicIconStickers(signal);
    }
    createForumTopic(chat_id, name, other, signal) {
      return this.raw.createForumTopic({ chat_id, name, ...other }, signal);
    }
    editForumTopic(chat_id, message_thread_id, other, signal) {
      return this.raw.editForumTopic({ chat_id, message_thread_id, ...other }, signal);
    }
    closeForumTopic(chat_id, message_thread_id, signal) {
      return this.raw.closeForumTopic({ chat_id, message_thread_id }, signal);
    }
    reopenForumTopic(chat_id, message_thread_id, signal) {
      return this.raw.reopenForumTopic({ chat_id, message_thread_id }, signal);
    }
    deleteForumTopic(chat_id, message_thread_id, signal) {
      return this.raw.deleteForumTopic({ chat_id, message_thread_id }, signal);
    }
    unpinAllForumTopicMessages(chat_id, message_thread_id, signal) {
      return this.raw.unpinAllForumTopicMessages({ chat_id, message_thread_id }, signal);
    }
    editGeneralForumTopic(chat_id, name, signal) {
      return this.raw.editGeneralForumTopic({ chat_id, name }, signal);
    }
    closeGeneralForumTopic(chat_id, signal) {
      return this.raw.closeGeneralForumTopic({ chat_id }, signal);
    }
    reopenGeneralForumTopic(chat_id, signal) {
      return this.raw.reopenGeneralForumTopic({ chat_id }, signal);
    }
    hideGeneralForumTopic(chat_id, signal) {
      return this.raw.hideGeneralForumTopic({ chat_id }, signal);
    }
    unhideGeneralForumTopic(chat_id, signal) {
      return this.raw.unhideGeneralForumTopic({ chat_id }, signal);
    }
    unpinAllGeneralForumTopicMessages(chat_id, signal) {
      return this.raw.unpinAllGeneralForumTopicMessages({ chat_id }, signal);
    }
    answerCallbackQuery(callback_query_id, other, signal) {
      return this.raw.answerCallbackQuery({ callback_query_id, ...other }, signal);
    }
    setMyName(name, other, signal) {
      return this.raw.setMyName({ name, ...other }, signal);
    }
    getMyName(other, signal) {
      return this.raw.getMyName(other !== null && other !== undefined ? other : {}, signal);
    }
    setMyCommands(commands, other, signal) {
      return this.raw.setMyCommands({ commands, ...other }, signal);
    }
    deleteMyCommands(other, signal) {
      return this.raw.deleteMyCommands({ ...other }, signal);
    }
    getMyCommands(other, signal) {
      return this.raw.getMyCommands({ ...other }, signal);
    }
    setMyDescription(description, other, signal) {
      return this.raw.setMyDescription({ description, ...other }, signal);
    }
    getMyDescription(other, signal) {
      return this.raw.getMyDescription({ ...other }, signal);
    }
    setMyShortDescription(short_description, other, signal) {
      return this.raw.setMyShortDescription({ short_description, ...other }, signal);
    }
    getMyShortDescription(other, signal) {
      return this.raw.getMyShortDescription({ ...other }, signal);
    }
    setMyProfilePhoto(photo, signal) {
      return this.raw.setMyProfilePhoto({ photo }, signal);
    }
    removeMyProfilePhoto(signal) {
      return this.raw.removeMyProfilePhoto(signal);
    }
    setChatMenuButton(other, signal) {
      return this.raw.setChatMenuButton({ ...other }, signal);
    }
    getChatMenuButton(other, signal) {
      return this.raw.getChatMenuButton({ ...other }, signal);
    }
    setMyDefaultAdministratorRights(other, signal) {
      return this.raw.setMyDefaultAdministratorRights({ ...other }, signal);
    }
    getMyDefaultAdministratorRights(other, signal) {
      return this.raw.getMyDefaultAdministratorRights({ ...other }, signal);
    }
    getMyStarBalance(signal) {
      return this.raw.getMyStarBalance(signal);
    }
    editMessageText(chat_id, message_id, text, other, signal) {
      return this.raw.editMessageText({ chat_id, message_id, text, ...other }, signal);
    }
    editMessageTextInline(inline_message_id, text, other, signal) {
      return this.raw.editMessageText({ inline_message_id, text, ...other }, signal);
    }
    editMessageCaption(chat_id, message_id, other, signal) {
      return this.raw.editMessageCaption({ chat_id, message_id, ...other }, signal);
    }
    editMessageCaptionInline(inline_message_id, other, signal) {
      return this.raw.editMessageCaption({ inline_message_id, ...other }, signal);
    }
    editMessageMedia(chat_id, message_id, media, other, signal) {
      return this.raw.editMessageMedia({ chat_id, message_id, media, ...other }, signal);
    }
    editMessageMediaInline(inline_message_id, media, other, signal) {
      return this.raw.editMessageMedia({ inline_message_id, media, ...other }, signal);
    }
    editMessageReplyMarkup(chat_id, message_id, other, signal) {
      return this.raw.editMessageReplyMarkup({ chat_id, message_id, ...other }, signal);
    }
    editMessageReplyMarkupInline(inline_message_id, other, signal) {
      return this.raw.editMessageReplyMarkup({ inline_message_id, ...other }, signal);
    }
    stopPoll(chat_id, message_id, other, signal) {
      return this.raw.stopPoll({ chat_id, message_id, ...other }, signal);
    }
    deleteMessage(chat_id, message_id, signal) {
      return this.raw.deleteMessage({ chat_id, message_id }, signal);
    }
    deleteMessages(chat_id, message_ids, signal) {
      return this.raw.deleteMessages({ chat_id, message_ids }, signal);
    }
    deleteBusinessMessages(business_connection_id, message_ids, signal) {
      return this.raw.deleteBusinessMessages({ business_connection_id, message_ids }, signal);
    }
    setBusinessAccountName(business_connection_id, first_name, other, signal) {
      return this.raw.setBusinessAccountName({ business_connection_id, first_name, ...other }, signal);
    }
    setBusinessAccountUsername(business_connection_id, username, signal) {
      return this.raw.setBusinessAccountUsername({ business_connection_id, username }, signal);
    }
    setBusinessAccountBio(business_connection_id, bio, signal) {
      return this.raw.setBusinessAccountBio({ business_connection_id, bio }, signal);
    }
    setBusinessAccountProfilePhoto(business_connection_id, photo, other, signal) {
      return this.raw.setBusinessAccountProfilePhoto({ business_connection_id, photo, ...other }, signal);
    }
    removeBusinessAccountProfilePhoto(business_connection_id, other, signal) {
      return this.raw.removeBusinessAccountProfilePhoto({ business_connection_id, ...other }, signal);
    }
    setBusinessAccountGiftSettings(business_connection_id, show_gift_button, accepted_gift_types, signal) {
      return this.raw.setBusinessAccountGiftSettings({ business_connection_id, show_gift_button, accepted_gift_types }, signal);
    }
    getBusinessAccountStarBalance(business_connection_id, signal) {
      return this.raw.getBusinessAccountStarBalance({ business_connection_id }, signal);
    }
    transferBusinessAccountStars(business_connection_id, star_count, signal) {
      return this.raw.transferBusinessAccountStars({ business_connection_id, star_count }, signal);
    }
    getBusinessAccountGifts(business_connection_id, other, signal) {
      return this.raw.getBusinessAccountGifts({ business_connection_id, ...other }, signal);
    }
    convertGiftToStars(business_connection_id, owned_gift_id, signal) {
      return this.raw.convertGiftToStars({ business_connection_id, owned_gift_id }, signal);
    }
    upgradeGift(business_connection_id, owned_gift_id, other, signal) {
      return this.raw.upgradeGift({ business_connection_id, owned_gift_id, ...other }, signal);
    }
    transferGift(business_connection_id, owned_gift_id, new_owner_chat_id, star_count, signal) {
      return this.raw.transferGift({
        business_connection_id,
        owned_gift_id,
        new_owner_chat_id,
        star_count
      }, signal);
    }
    postStory(business_connection_id, content, active_period, other, signal) {
      return this.raw.postStory({ business_connection_id, content, active_period, ...other }, signal);
    }
    repostStory(business_connection_id, from_chat_id, from_story_id, active_period, other, signal) {
      return this.raw.repostStory({
        business_connection_id,
        from_chat_id,
        from_story_id,
        active_period,
        ...other
      }, signal);
    }
    editStory(business_connection_id, story_id, content, other, signal) {
      return this.raw.editStory({ business_connection_id, story_id, content, ...other }, signal);
    }
    deleteStory(business_connection_id, story_id, signal) {
      return this.raw.deleteStory({ business_connection_id, story_id }, signal);
    }
    sendSticker(chat_id, sticker, other, signal) {
      return this.raw.sendSticker({ chat_id, sticker, ...other }, signal);
    }
    getStickerSet(name, signal) {
      return this.raw.getStickerSet({ name }, signal);
    }
    getCustomEmojiStickers(custom_emoji_ids, signal) {
      return this.raw.getCustomEmojiStickers({ custom_emoji_ids }, signal);
    }
    uploadStickerFile(user_id, sticker_format, sticker, signal) {
      return this.raw.uploadStickerFile({ user_id, sticker_format, sticker }, signal);
    }
    createNewStickerSet(user_id, name, title, stickers, other, signal) {
      return this.raw.createNewStickerSet({ user_id, name, title, stickers, ...other }, signal);
    }
    addStickerToSet(user_id, name, sticker, signal) {
      return this.raw.addStickerToSet({ user_id, name, sticker }, signal);
    }
    setStickerPositionInSet(sticker, position, signal) {
      return this.raw.setStickerPositionInSet({ sticker, position }, signal);
    }
    deleteStickerFromSet(sticker, signal) {
      return this.raw.deleteStickerFromSet({ sticker }, signal);
    }
    replaceStickerInSet(user_id, name, old_sticker, sticker, signal) {
      return this.raw.replaceStickerInSet({ user_id, name, old_sticker, sticker }, signal);
    }
    setStickerEmojiList(sticker, emoji_list, signal) {
      return this.raw.setStickerEmojiList({ sticker, emoji_list }, signal);
    }
    setStickerKeywords(sticker, keywords, signal) {
      return this.raw.setStickerKeywords({ sticker, keywords }, signal);
    }
    setStickerMaskPosition(sticker, mask_position, signal) {
      return this.raw.setStickerMaskPosition({ sticker, mask_position }, signal);
    }
    setStickerSetTitle(name, title, signal) {
      return this.raw.setStickerSetTitle({ name, title }, signal);
    }
    deleteStickerSet(name, signal) {
      return this.raw.deleteStickerSet({ name }, signal);
    }
    setStickerSetThumbnail(name, user_id, thumbnail, format, signal) {
      return this.raw.setStickerSetThumbnail({ name, user_id, thumbnail, format }, signal);
    }
    setCustomEmojiStickerSetThumbnail(name, custom_emoji_id, signal) {
      return this.raw.setCustomEmojiStickerSetThumbnail({
        name,
        custom_emoji_id
      }, signal);
    }
    getAvailableGifts(signal) {
      return this.raw.getAvailableGifts(signal);
    }
    sendGift(user_id, gift_id, other, signal) {
      return this.raw.sendGift({ user_id, gift_id, ...other }, signal);
    }
    giftPremiumSubscription(user_id, month_count, star_count, other, signal) {
      return this.raw.giftPremiumSubscription({ user_id, month_count, star_count, ...other }, signal);
    }
    sendGiftToChannel(chat_id, gift_id, other, signal) {
      return this.raw.sendGift({ chat_id, gift_id, ...other }, signal);
    }
    answerInlineQuery(inline_query_id, results, other, signal) {
      return this.raw.answerInlineQuery({ inline_query_id, results, ...other }, signal);
    }
    answerWebAppQuery(web_app_query_id, result, signal) {
      return this.raw.answerWebAppQuery({ web_app_query_id, result }, signal);
    }
    savePreparedInlineMessage(user_id, result, other, signal) {
      return this.raw.savePreparedInlineMessage({ user_id, result, ...other }, signal);
    }
    sendInvoice(chat_id, title, description, payload, currency, prices, other, signal) {
      return this.raw.sendInvoice({
        chat_id,
        title,
        description,
        payload,
        currency,
        prices,
        ...other
      }, signal);
    }
    createInvoiceLink(title, description, payload, provider_token, currency, prices, other, signal) {
      return this.raw.createInvoiceLink({
        title,
        description,
        payload,
        provider_token,
        currency,
        prices,
        ...other
      }, signal);
    }
    answerShippingQuery(shipping_query_id, ok, other, signal) {
      return this.raw.answerShippingQuery({ shipping_query_id, ok, ...other }, signal);
    }
    answerPreCheckoutQuery(pre_checkout_query_id, ok, other, signal) {
      return this.raw.answerPreCheckoutQuery({ pre_checkout_query_id, ok, ...other }, signal);
    }
    getStarTransactions(other, signal) {
      return this.raw.getStarTransactions({ ...other }, signal);
    }
    refundStarPayment(user_id, telegram_payment_charge_id, signal) {
      return this.raw.refundStarPayment({ user_id, telegram_payment_charge_id }, signal);
    }
    editUserStarSubscription(user_id, telegram_payment_charge_id, is_canceled, signal) {
      return this.raw.editUserStarSubscription({ user_id, telegram_payment_charge_id, is_canceled }, signal);
    }
    verifyUser(user_id, other, signal) {
      return this.raw.verifyUser({ user_id, ...other }, signal);
    }
    verifyChat(chat_id, other, signal) {
      return this.raw.verifyChat({ chat_id, ...other }, signal);
    }
    removeUserVerification(user_id, signal) {
      return this.raw.removeUserVerification({ user_id }, signal);
    }
    removeChatVerification(chat_id, signal) {
      return this.raw.removeChatVerification({ chat_id }, signal);
    }
    readBusinessMessage(business_connection_id, chat_id, message_id, signal) {
      return this.raw.readBusinessMessage({ business_connection_id, chat_id, message_id }, signal);
    }
    setPassportDataErrors(user_id, errors, signal) {
      return this.raw.setPassportDataErrors({ user_id, errors }, signal);
    }
    sendGame(chat_id, game_short_name, other, signal) {
      return this.raw.sendGame({ chat_id, game_short_name, ...other }, signal);
    }
    setGameScore(chat_id, message_id, user_id, score, other, signal) {
      return this.raw.setGameScore({ chat_id, message_id, user_id, score, ...other }, signal);
    }
    setGameScoreInline(inline_message_id, user_id, score, other, signal) {
      return this.raw.setGameScore({ inline_message_id, user_id, score, ...other }, signal);
    }
    getGameHighScores(chat_id, message_id, user_id, signal) {
      return this.raw.getGameHighScores({ chat_id, message_id, user_id }, signal);
    }
    getGameHighScoresInline(inline_message_id, user_id, signal) {
      return this.raw.getGameHighScores({ inline_message_id, user_id }, signal);
    }
  }
  exports.Api = Api;
});

// node_modules/grammy/out/bot.js
var require_bot = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.Bot = exports.BotError = exports.DEFAULT_UPDATE_TYPES = undefined;
  var composer_js_1 = require_composer();
  Object.defineProperty(exports, "BotError", { enumerable: true, get: function() {
    return composer_js_1.BotError;
  } });
  var context_js_1 = require_context();
  var api_js_1 = require_api();
  var error_js_1 = require_error();
  var filter_js_1 = require_filter();
  var platform_node_js_1 = require_platform_node();
  var debug = (0, platform_node_js_1.debug)("grammy:bot");
  var debugWarn = (0, platform_node_js_1.debug)("grammy:warn");
  var debugErr = (0, platform_node_js_1.debug)("grammy:error");
  exports.DEFAULT_UPDATE_TYPES = [
    "message",
    "edited_message",
    "channel_post",
    "edited_channel_post",
    "business_connection",
    "business_message",
    "edited_business_message",
    "deleted_business_messages",
    "inline_query",
    "chosen_inline_result",
    "callback_query",
    "shipping_query",
    "pre_checkout_query",
    "purchased_paid_media",
    "poll",
    "poll_answer",
    "my_chat_member",
    "chat_join_request",
    "chat_boost",
    "removed_chat_boost"
  ];

  class Bot extends composer_js_1.Composer {
    constructor(token, config) {
      var _a;
      super();
      this.token = token;
      this.pollingRunning = false;
      this.lastTriedUpdateId = 0;
      this.observedUpdateTypes = new Set;
      this.errorHandler = async (err) => {
        var _a2, _b;
        console.error("Error in middleware while handling update", (_b = (_a2 = err.ctx) === null || _a2 === undefined ? undefined : _a2.update) === null || _b === undefined ? undefined : _b.update_id, err.error);
        console.error("No error handler was set!");
        console.error("Set your own error handler with `bot.catch = ...`");
        if (this.pollingRunning) {
          console.error("Stopping bot");
          await this.stop();
        }
        throw err;
      };
      if (!token)
        throw new Error("Empty token!");
      this.me = config === null || config === undefined ? undefined : config.botInfo;
      this.clientConfig = config === null || config === undefined ? undefined : config.client;
      this.ContextConstructor = (_a = config === null || config === undefined ? undefined : config.ContextConstructor) !== null && _a !== undefined ? _a : context_js_1.Context;
      this.api = new api_js_1.Api(token, this.clientConfig);
    }
    set botInfo(botInfo) {
      this.me = botInfo;
    }
    get botInfo() {
      if (this.me === undefined) {
        throw new Error("Bot information unavailable! Make sure to call `await bot.init()` before accessing `bot.botInfo`!");
      }
      return this.me;
    }
    on(filter, ...middleware) {
      for (const [u] of (0, filter_js_1.parse)(filter).flatMap(filter_js_1.preprocess)) {
        this.observedUpdateTypes.add(u);
      }
      return super.on(filter, ...middleware);
    }
    reaction(reaction, ...middleware) {
      this.observedUpdateTypes.add("message_reaction");
      return super.reaction(reaction, ...middleware);
    }
    isInited() {
      return this.me !== undefined;
    }
    async init(signal) {
      var _a;
      if (!this.isInited()) {
        debug("Initializing bot");
        (_a = this.mePromise) !== null && _a !== undefined || (this.mePromise = withRetries(() => this.api.getMe(signal), signal));
        let me;
        try {
          me = await this.mePromise;
        } finally {
          this.mePromise = undefined;
        }
        if (this.me === undefined)
          this.me = me;
        else
          debug("Bot info was set by now, will not overwrite");
      }
      debug(`I am ${this.me.username}!`);
    }
    async handleUpdates(updates) {
      for (const update of updates) {
        this.lastTriedUpdateId = update.update_id;
        try {
          await this.handleUpdate(update);
        } catch (err) {
          if (err instanceof composer_js_1.BotError) {
            await this.errorHandler(err);
          } else {
            console.error("FATAL: grammY unable to handle:", err);
            throw err;
          }
        }
      }
    }
    async handleUpdate(update, webhookReplyEnvelope) {
      if (this.me === undefined) {
        throw new Error("Bot not initialized! Either call `await bot.init()`, or directly set the `botInfo` option in the `Bot` constructor to specify a known bot info object.");
      }
      debug(`Processing update ${update.update_id}`);
      const api = new api_js_1.Api(this.token, this.clientConfig, webhookReplyEnvelope);
      const t = this.api.config.installedTransformers();
      if (t.length > 0)
        api.config.use(...t);
      const ctx = new this.ContextConstructor(update, api, this.me);
      try {
        await (0, composer_js_1.run)(this.middleware(), ctx);
      } catch (err) {
        debugErr(`Error in middleware for update ${update.update_id}`);
        throw new composer_js_1.BotError(err, ctx);
      }
    }
    async start(options) {
      var _a, _b, _c;
      const setup = [];
      if (!this.isInited()) {
        setup.push(this.init((_a = this.pollingAbortController) === null || _a === undefined ? undefined : _a.signal));
      }
      if (this.pollingRunning) {
        await Promise.all(setup);
        debug("Simple long polling already running!");
        return;
      }
      this.pollingRunning = true;
      this.pollingAbortController = new shim_node_js_1.AbortController;
      try {
        setup.push(withRetries(async () => {
          var _a2;
          await this.api.deleteWebhook({
            drop_pending_updates: options === null || options === undefined ? undefined : options.drop_pending_updates
          }, (_a2 = this.pollingAbortController) === null || _a2 === undefined ? undefined : _a2.signal);
        }, (_b = this.pollingAbortController) === null || _b === undefined ? undefined : _b.signal));
        await Promise.all(setup);
        await ((_c = options === null || options === undefined ? undefined : options.onStart) === null || _c === undefined ? undefined : _c.call(options, this.botInfo));
      } catch (err) {
        this.pollingRunning = false;
        this.pollingAbortController = undefined;
        throw err;
      }
      if (!this.pollingRunning)
        return;
      validateAllowedUpdates(this.observedUpdateTypes, options === null || options === undefined ? undefined : options.allowed_updates);
      this.use = noUseFunction;
      debug("Starting simple long polling");
      await this.loop(options);
      debug("Middleware is done running");
    }
    async stop() {
      var _a;
      if (this.pollingRunning) {
        debug("Stopping bot, saving update offset");
        this.pollingRunning = false;
        (_a = this.pollingAbortController) === null || _a === undefined || _a.abort();
        const offset = this.lastTriedUpdateId + 1;
        await this.api.getUpdates({ offset, limit: 1 }).finally(() => this.pollingAbortController = undefined);
      } else {
        debug("Bot is not running!");
      }
    }
    isRunning() {
      return this.pollingRunning;
    }
    catch(errorHandler) {
      this.errorHandler = errorHandler;
    }
    async loop(options) {
      var _a, _b;
      const limit = options === null || options === undefined ? undefined : options.limit;
      const timeout = (_a = options === null || options === undefined ? undefined : options.timeout) !== null && _a !== undefined ? _a : 30;
      let allowed_updates = (_b = options === null || options === undefined ? undefined : options.allowed_updates) !== null && _b !== undefined ? _b : [];
      try {
        while (this.pollingRunning) {
          const updates = await this.fetchUpdates({ limit, timeout, allowed_updates });
          if (updates === undefined)
            break;
          await this.handleUpdates(updates);
          allowed_updates = undefined;
        }
      } finally {
        this.pollingRunning = false;
      }
    }
    async fetchUpdates({ limit, timeout, allowed_updates }) {
      var _a;
      const offset = this.lastTriedUpdateId + 1;
      let updates = undefined;
      do {
        try {
          updates = await this.api.getUpdates({ offset, limit, timeout, allowed_updates }, (_a = this.pollingAbortController) === null || _a === undefined ? undefined : _a.signal);
        } catch (error) {
          await this.handlePollingError(error);
        }
      } while (updates === undefined && this.pollingRunning);
      return updates;
    }
    async handlePollingError(error) {
      var _a;
      if (!this.pollingRunning) {
        debug("Pending getUpdates request cancelled");
        return;
      }
      let sleepSeconds = 3;
      if (error instanceof error_js_1.GrammyError) {
        debugErr(error.message);
        if (error.error_code === 401 || error.error_code === 409) {
          throw error;
        } else if (error.error_code === 429) {
          debugErr("Bot API server is closing.");
          sleepSeconds = (_a = error.parameters.retry_after) !== null && _a !== undefined ? _a : sleepSeconds;
        }
      } else
        debugErr(error);
      debugErr(`Call to getUpdates failed, retrying in ${sleepSeconds} seconds ...`);
      await sleep(sleepSeconds);
    }
  }
  exports.Bot = Bot;
  async function withRetries(task, signal) {
    const INITIAL_DELAY = 50;
    let lastDelay = INITIAL_DELAY;
    async function handleError(error) {
      let delay = false;
      let strategy = "rethrow";
      if (error instanceof error_js_1.HttpError) {
        delay = true;
        strategy = "retry";
      } else if (error instanceof error_js_1.GrammyError) {
        if (error.error_code >= 500) {
          delay = true;
          strategy = "retry";
        } else if (error.error_code === 429) {
          const retryAfter = error.parameters.retry_after;
          if (typeof retryAfter === "number") {
            await sleep(retryAfter, signal);
            lastDelay = INITIAL_DELAY;
          } else {
            delay = true;
          }
          strategy = "retry";
        }
      }
      if (delay) {
        if (lastDelay !== INITIAL_DELAY) {
          await sleep(lastDelay, signal);
        }
        const TWENTY_MINUTES = 20 * 60 * 1000;
        lastDelay = Math.min(TWENTY_MINUTES, 2 * lastDelay);
      }
      return strategy;
    }
    let result = { ok: false };
    while (!result.ok) {
      try {
        result = { ok: true, value: await task() };
      } catch (error) {
        debugErr(error);
        const strategy = await handleError(error);
        switch (strategy) {
          case "retry":
            continue;
          case "rethrow":
            throw error;
        }
      }
    }
    return result.value;
  }
  async function sleep(seconds, signal) {
    let handle;
    let reject;
    function abort() {
      reject === null || reject === undefined || reject(new Error("Aborted delay"));
      if (handle !== undefined)
        clearTimeout(handle);
    }
    try {
      await new Promise((res, rej) => {
        reject = rej;
        if (signal === null || signal === undefined ? undefined : signal.aborted) {
          abort();
          return;
        }
        signal === null || signal === undefined || signal.addEventListener("abort", abort);
        handle = setTimeout(res, 1000 * seconds);
      });
    } finally {
      signal === null || signal === undefined || signal.removeEventListener("abort", abort);
    }
  }
  function validateAllowedUpdates(updates, allowed = exports.DEFAULT_UPDATE_TYPES) {
    const impossible = Array.from(updates).filter((u) => !allowed.includes(u));
    if (impossible.length > 0) {
      debugWarn(`You registered listeners for the following update types, but you did not specify them in \`allowed_updates\` so they may not be received: ${impossible.map((u) => `'${u}'`).join(", ")}`);
    }
  }
  function noUseFunction() {
    throw new Error(`It looks like you are registering more listeners on your bot from within other listeners! This means that every time your bot handles a message like this one, new listeners will be added. This list grows until your machine crashes, so grammY throws this error to tell you that you should probably do things a bit differently. If you're unsure how to resolve this problem, you can ask in the group chat: https://telegram.me/grammyjs

On the other hand, if you actually know what you're doing and you do need to install further middleware while your bot is running, consider installing a composer instance on your bot, and in turn augment the composer after the fact. This way, you can circumvent this protection against memory leaks.`);
  }
  var shim_node_js_1 = require_shim_node();
});

// node_modules/grammy/out/convenience/constants.js
var require_constants = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.API_CONSTANTS = undefined;
  var bot_js_1 = require_bot();
  var ALL_UPDATE_TYPES = [
    ...bot_js_1.DEFAULT_UPDATE_TYPES,
    "chat_member",
    "message_reaction",
    "message_reaction_count"
  ];
  var ALL_CHAT_PERMISSIONS = {
    can_send_messages: true,
    can_send_audios: true,
    can_send_documents: true,
    can_send_photos: true,
    can_send_videos: true,
    can_send_video_notes: true,
    can_send_voice_notes: true,
    can_send_polls: true,
    can_send_other_messages: true,
    can_add_web_page_previews: true,
    can_change_info: true,
    can_invite_users: true,
    can_edit_tag: true,
    can_pin_messages: true,
    can_manage_topics: true
  };
  exports.API_CONSTANTS = {
    DEFAULT_UPDATE_TYPES: bot_js_1.DEFAULT_UPDATE_TYPES,
    ALL_UPDATE_TYPES,
    ALL_CHAT_PERMISSIONS
  };
  Object.freeze(exports.API_CONSTANTS);
});

// node_modules/grammy/out/convenience/inline_query.js
var require_inline_query = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.InlineQueryResultBuilder = undefined;
  function inputMessage(queryTemplate) {
    return {
      ...queryTemplate,
      ...inputMessageMethods(queryTemplate)
    };
  }
  function inputMessageMethods(queryTemplate) {
    return {
      text(message_text, options = {}) {
        const content = {
          message_text,
          ...options
        };
        return { ...queryTemplate, input_message_content: content };
      },
      location(latitude, longitude, options = {}) {
        const content = {
          latitude,
          longitude,
          ...options
        };
        return { ...queryTemplate, input_message_content: content };
      },
      venue(title, latitude, longitude, address, options) {
        const content = {
          title,
          latitude,
          longitude,
          address,
          ...options
        };
        return { ...queryTemplate, input_message_content: content };
      },
      contact(first_name, phone_number, options = {}) {
        const content = {
          first_name,
          phone_number,
          ...options
        };
        return { ...queryTemplate, input_message_content: content };
      },
      invoice(title, description, payload, provider_token, currency, prices, options = {}) {
        const content = {
          title,
          description,
          payload,
          provider_token,
          currency,
          prices,
          ...options
        };
        return { ...queryTemplate, input_message_content: content };
      }
    };
  }
  exports.InlineQueryResultBuilder = {
    article(id, title, options = {}) {
      return inputMessageMethods({ type: "article", id, title, ...options });
    },
    audio(id, title, audio_url, options = {}) {
      return inputMessage({
        type: "audio",
        id,
        title,
        audio_url: typeof audio_url === "string" ? audio_url : audio_url.href,
        ...options
      });
    },
    audioCached(id, audio_file_id, options = {}) {
      return inputMessage({ type: "audio", id, audio_file_id, ...options });
    },
    contact(id, phone_number, first_name, options = {}) {
      return inputMessage({ type: "contact", id, phone_number, first_name, ...options });
    },
    documentPdf(id, title, document_url, options = {}) {
      return inputMessage({
        type: "document",
        mime_type: "application/pdf",
        id,
        title,
        document_url: typeof document_url === "string" ? document_url : document_url.href,
        ...options
      });
    },
    documentZip(id, title, document_url, options = {}) {
      return inputMessage({
        type: "document",
        mime_type: "application/zip",
        id,
        title,
        document_url: typeof document_url === "string" ? document_url : document_url.href,
        ...options
      });
    },
    documentCached(id, title, document_file_id, options = {}) {
      return inputMessage({ type: "document", id, title, document_file_id, ...options });
    },
    game(id, game_short_name, options = {}) {
      return { type: "game", id, game_short_name, ...options };
    },
    gif(id, gif_url, thumbnail_url, options = {}) {
      return inputMessage({
        type: "gif",
        id,
        gif_url: typeof gif_url === "string" ? gif_url : gif_url.href,
        thumbnail_url: typeof thumbnail_url === "string" ? thumbnail_url : thumbnail_url.href,
        ...options
      });
    },
    gifCached(id, gif_file_id, options = {}) {
      return inputMessage({ type: "gif", id, gif_file_id, ...options });
    },
    location(id, title, latitude, longitude, options = {}) {
      return inputMessage({ type: "location", id, title, latitude, longitude, ...options });
    },
    mpeg4gif(id, mpeg4_url, thumbnail_url, options = {}) {
      return inputMessage({
        type: "mpeg4_gif",
        id,
        mpeg4_url: typeof mpeg4_url === "string" ? mpeg4_url : mpeg4_url.href,
        thumbnail_url: typeof thumbnail_url === "string" ? thumbnail_url : thumbnail_url.href,
        ...options
      });
    },
    mpeg4gifCached(id, mpeg4_file_id, options = {}) {
      return inputMessage({ type: "mpeg4_gif", id, mpeg4_file_id, ...options });
    },
    photo(id, photo_url, options = {}) {
      const photoUrl = typeof photo_url === "string" ? photo_url : photo_url.href;
      return inputMessage({
        type: "photo",
        id,
        photo_url: photoUrl,
        thumbnail_url: photoUrl,
        ...options
      });
    },
    photoCached(id, photo_file_id, options = {}) {
      return inputMessage({ type: "photo", id, photo_file_id, ...options });
    },
    stickerCached(id, sticker_file_id, options = {}) {
      return inputMessage({ type: "sticker", id, sticker_file_id, ...options });
    },
    venue(id, title, latitude, longitude, address, options = {}) {
      return inputMessage({
        type: "venue",
        id,
        title,
        latitude,
        longitude,
        address,
        ...options
      });
    },
    videoHtml(id, title, video_url, thumbnail_url, options = {}) {
      return inputMessageMethods({
        type: "video",
        mime_type: "text/html",
        id,
        title,
        video_url: typeof video_url === "string" ? video_url : video_url.href,
        thumbnail_url: typeof thumbnail_url === "string" ? thumbnail_url : thumbnail_url.href,
        ...options
      });
    },
    videoMp4(id, title, video_url, thumbnail_url, options = {}) {
      return inputMessage({
        type: "video",
        mime_type: "video/mp4",
        id,
        title,
        video_url: typeof video_url === "string" ? video_url : video_url.href,
        thumbnail_url: typeof thumbnail_url === "string" ? thumbnail_url : thumbnail_url.href,
        ...options
      });
    },
    videoCached(id, title, video_file_id, options = {}) {
      return inputMessage({ type: "video", id, title, video_file_id, ...options });
    },
    voice(id, title, voice_url, options = {}) {
      return inputMessage({
        type: "voice",
        id,
        title,
        voice_url: typeof voice_url === "string" ? voice_url : voice_url.href,
        ...options
      });
    },
    voiceCached(id, title, voice_file_id, options = {}) {
      return inputMessage({ type: "voice", id, title, voice_file_id, ...options });
    }
  };
});

// node_modules/grammy/out/convenience/input_media.js
var require_input_media = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.InputMediaBuilder = undefined;
  exports.InputMediaBuilder = {
    photo(media, options = {}) {
      return { type: "photo", media, ...options };
    },
    video(media, options = {}) {
      return { type: "video", media, ...options };
    },
    animation(media, options = {}) {
      return { type: "animation", media, ...options };
    },
    audio(media, options = {}) {
      return { type: "audio", media, ...options };
    },
    document(media, options = {}) {
      return { type: "document", media, ...options };
    }
  };
});

// node_modules/grammy/out/convenience/keyboard.js
var require_keyboard = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.InlineKeyboard = exports.Keyboard = undefined;

  class Keyboard {
    constructor(keyboard = [[]]) {
      this.keyboard = keyboard;
    }
    add(...buttons) {
      var _a;
      (_a = this.keyboard[this.keyboard.length - 1]) === null || _a === undefined || _a.push(...buttons);
      return this;
    }
    row(...buttons) {
      this.keyboard.push(buttons);
      return this;
    }
    text(text, options) {
      return this.add(Keyboard.text(text, options));
    }
    static text(text, options) {
      return typeof options === "string" ? { text, style: options } : { text, ...options };
    }
    requestUsers(text, requestId, options = {}) {
      return this.add(Keyboard.requestUsers(text, requestId, options));
    }
    static requestUsers(text, requestId, options = {}) {
      return typeof text === "string" ? { text, request_users: { request_id: requestId, ...options } } : { ...text, request_users: { request_id: requestId, ...options } };
    }
    requestChat(text, requestId, options = {
      chat_is_channel: false
    }) {
      return this.add(Keyboard.requestChat(text, requestId, options));
    }
    static requestChat(text, requestId, options = {
      chat_is_channel: false
    }) {
      const request_chat = { request_id: requestId, ...options };
      return typeof text === "string" ? { text, request_chat } : { ...text, request_chat };
    }
    requestContact(text) {
      return this.add(Keyboard.requestContact(text));
    }
    static requestContact(text) {
      const request_contact = true;
      return typeof text === "string" ? { text, request_contact } : { ...text, request_contact };
    }
    requestLocation(text) {
      return this.add(Keyboard.requestLocation(text));
    }
    static requestLocation(text) {
      const request_location = true;
      return typeof text === "string" ? { text, request_location } : { ...text, request_location };
    }
    requestPoll(text, type) {
      return this.add(Keyboard.requestPoll(text, type));
    }
    static requestPoll(text, type) {
      const request_poll = { type };
      return typeof text === "string" ? { text, request_poll } : { ...text, request_poll };
    }
    webApp(text, url) {
      return this.add(Keyboard.webApp(text, url));
    }
    static webApp(text, url) {
      const web_app = { url };
      return typeof text === "string" ? { text, web_app } : { ...text, web_app };
    }
    style(style) {
      const rows = this.keyboard.length;
      if (rows === 0) {
        throw new Error("Need to add a button before applying a style!");
      }
      const lastRow = this.keyboard[rows - 1];
      const cols = lastRow.length;
      if (cols === 0) {
        throw new Error("Need to add a button before applying a style!");
      }
      let lastButton = lastRow[cols - 1];
      if (typeof lastButton === "string") {
        lastButton = { text: lastButton };
        lastRow[cols - 1] = lastButton;
      }
      lastButton.style = style;
      return this;
    }
    danger() {
      return this.style("danger");
    }
    success() {
      return this.style("success");
    }
    primary() {
      return this.style("primary");
    }
    icon(icon) {
      const rows = this.keyboard.length;
      if (rows === 0) {
        throw new Error("Need to add a button before adding an icon!");
      }
      const lastRow = this.keyboard[rows - 1];
      const cols = lastRow.length;
      if (cols === 0) {
        throw new Error("Need to add a button before adding an icon!");
      }
      let lastButton = lastRow[cols - 1];
      if (typeof lastButton === "string") {
        lastButton = { text: lastButton };
        lastRow[cols - 1] = lastButton;
      }
      lastButton.icon_custom_emoji_id = icon;
      return this;
    }
    persistent(isEnabled = true) {
      this.is_persistent = isEnabled;
      return this;
    }
    selected(isEnabled = true) {
      this.selective = isEnabled;
      return this;
    }
    oneTime(isEnabled = true) {
      this.one_time_keyboard = isEnabled;
      return this;
    }
    resized(isEnabled = true) {
      this.resize_keyboard = isEnabled;
      return this;
    }
    placeholder(value) {
      this.input_field_placeholder = value;
      return this;
    }
    toTransposed() {
      const original = this.keyboard;
      const transposed = transpose(original);
      return this.clone(transposed);
    }
    toFlowed(columns, options = {}) {
      const original = this.keyboard;
      const flowed = reflow(original, columns, options);
      return this.clone(flowed);
    }
    clone(keyboard = this.keyboard) {
      const clone = new Keyboard(keyboard.map((row) => row.slice()));
      clone.is_persistent = this.is_persistent;
      clone.selective = this.selective;
      clone.one_time_keyboard = this.one_time_keyboard;
      clone.resize_keyboard = this.resize_keyboard;
      clone.input_field_placeholder = this.input_field_placeholder;
      return clone;
    }
    append(...sources) {
      for (const source of sources) {
        const keyboard = Keyboard.from(source);
        this.keyboard.push(...keyboard.keyboard.map((row) => row.slice()));
      }
      return this;
    }
    build() {
      return this.keyboard;
    }
    static from(source) {
      if (source instanceof Keyboard)
        return source.clone();
      function toButton(btn) {
        return typeof btn === "string" ? Keyboard.text(btn) : btn;
      }
      return new Keyboard(source.map((row) => row.map(toButton)));
    }
  }
  exports.Keyboard = Keyboard;

  class InlineKeyboard {
    constructor(inline_keyboard = [[]]) {
      this.inline_keyboard = inline_keyboard;
    }
    add(...buttons) {
      var _a;
      (_a = this.inline_keyboard[this.inline_keyboard.length - 1]) === null || _a === undefined || _a.push(...buttons);
      return this;
    }
    row(...buttons) {
      this.inline_keyboard.push(buttons);
      return this;
    }
    url(text, url) {
      return this.add(InlineKeyboard.url(text, url));
    }
    static url(text, url) {
      return typeof text === "string" ? { text, url } : { ...text, url };
    }
    text(text, data = typeof text === "string" ? text : text.text) {
      return this.add(InlineKeyboard.text(text, data));
    }
    static text(text, data = typeof text === "string" ? text : text.text) {
      return typeof text === "string" ? { text, callback_data: data } : { ...text, callback_data: data };
    }
    webApp(text, url) {
      return this.add(InlineKeyboard.webApp(text, url));
    }
    static webApp(text, url) {
      const web_app = typeof url === "string" ? { url } : url;
      return typeof text === "string" ? { text, web_app } : { ...text, web_app };
    }
    login(text, loginUrl) {
      return this.add(InlineKeyboard.login(text, loginUrl));
    }
    static login(text, loginUrl) {
      const login_url = typeof loginUrl === "string" ? { url: loginUrl } : loginUrl;
      return typeof text === "string" ? { text, login_url } : { ...text, login_url };
    }
    switchInline(text, query = "") {
      return this.add(InlineKeyboard.switchInline(text, query));
    }
    static switchInline(text, query = "") {
      return typeof text === "string" ? { text, switch_inline_query: query } : { ...text, switch_inline_query: query };
    }
    switchInlineCurrent(text, query = "") {
      return this.add(InlineKeyboard.switchInlineCurrent(text, query));
    }
    static switchInlineCurrent(text, query = "") {
      return typeof text === "string" ? { text, switch_inline_query_current_chat: query } : { ...text, switch_inline_query_current_chat: query };
    }
    switchInlineChosen(text, query = {}) {
      return this.add(InlineKeyboard.switchInlineChosen(text, query));
    }
    static switchInlineChosen(text, query = {}) {
      return typeof text === "string" ? { text, switch_inline_query_chosen_chat: query } : { ...text, switch_inline_query_chosen_chat: query };
    }
    copyText(text, copyText) {
      return this.add(InlineKeyboard.copyText(text, copyText));
    }
    static copyText(text, copyText) {
      const copy_text = typeof copyText === "string" ? { text: copyText } : copyText;
      return typeof text === "string" ? { text, copy_text } : { ...text, copy_text };
    }
    game(text) {
      return this.add(InlineKeyboard.game(text));
    }
    static game(text) {
      const callback_game = {};
      return typeof text === "string" ? { text, callback_game } : { ...text, callback_game };
    }
    pay(text) {
      return this.add(InlineKeyboard.pay(text));
    }
    static pay(text) {
      const pay = true;
      return typeof text === "string" ? { text, pay } : { ...text, pay };
    }
    style(style) {
      const rows = this.inline_keyboard.length;
      if (rows === 0) {
        throw new Error("Need to add a button before applying a style!");
      }
      const lastRow = this.inline_keyboard[rows - 1];
      const cols = lastRow.length;
      if (cols === 0) {
        throw new Error("Need to add a button before applying a style!");
      }
      lastRow[cols - 1].style = style;
      return this;
    }
    danger() {
      return this.style("danger");
    }
    success() {
      return this.style("success");
    }
    primary() {
      return this.style("primary");
    }
    icon(icon) {
      const rows = this.inline_keyboard.length;
      if (rows === 0) {
        throw new Error("Need to add a button before adding an icon!");
      }
      const lastRow = this.inline_keyboard[rows - 1];
      const cols = lastRow.length;
      if (cols === 0) {
        throw new Error("Need to add a button before adding an icon!");
      }
      lastRow[cols - 1].icon_custom_emoji_id = icon;
      return this;
    }
    toTransposed() {
      const original = this.inline_keyboard;
      const transposed = transpose(original);
      return new InlineKeyboard(transposed);
    }
    toFlowed(columns, options = {}) {
      const original = this.inline_keyboard;
      const flowed = reflow(original, columns, options);
      return new InlineKeyboard(flowed);
    }
    clone() {
      return new InlineKeyboard(this.inline_keyboard.map((row) => row.slice()));
    }
    append(...sources) {
      for (const source of sources) {
        const keyboard = InlineKeyboard.from(source);
        this.inline_keyboard.push(...keyboard.inline_keyboard.map((row) => row.slice()));
      }
      return this;
    }
    static from(source) {
      if (source instanceof InlineKeyboard)
        return source.clone();
      return new InlineKeyboard(source.map((row) => row.slice()));
    }
  }
  exports.InlineKeyboard = InlineKeyboard;
  function transpose(grid) {
    var _a;
    const transposed = [];
    for (let i = 0;i < grid.length; i++) {
      const row = grid[i];
      for (let j = 0;j < row.length; j++) {
        const button = row[j];
        ((_a = transposed[j]) !== null && _a !== undefined ? _a : transposed[j] = []).push(button);
      }
    }
    return transposed;
  }
  function reflow(grid, columns, { fillLastRow = false }) {
    var _a;
    let first = columns;
    if (fillLastRow) {
      const buttonCount = grid.map((row) => row.length).reduce((a, b) => a + b, 0);
      first = buttonCount % columns;
    }
    const reflowed = [];
    for (const row of grid) {
      for (const button of row) {
        const at = Math.max(0, reflowed.length - 1);
        const max = at === 0 ? first : columns;
        let next = (_a = reflowed[at]) !== null && _a !== undefined ? _a : reflowed[at] = [];
        if (next.length === max) {
          next = [];
          reflowed.push(next);
        }
        next.push(button);
      }
    }
    return reflowed;
  }
});

// node_modules/grammy/out/convenience/session.js
var require_session = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.MemorySessionStorage = undefined;
  exports.session = session;
  exports.lazySession = lazySession;
  exports.enhanceStorage = enhanceStorage;
  var platform_node_js_1 = require_platform_node();
  var debug = (0, platform_node_js_1.debug)("grammy:session");
  function session(options = {}) {
    return options.type === "multi" ? strictMultiSession(options) : strictSingleSession(options);
  }
  function strictSingleSession(options) {
    const { initial, storage, getSessionKey, custom } = fillDefaults(options);
    return async (ctx, next) => {
      const propSession = new PropertySession(storage, ctx, "session", initial);
      const key = await getSessionKey(ctx);
      await propSession.init(key, { custom, lazy: false });
      await next();
      await propSession.finish();
    };
  }
  function strictMultiSession(options) {
    const props = Object.keys(options).filter((k) => k !== "type");
    const defaults = Object.fromEntries(props.map((prop) => [prop, fillDefaults(options[prop])]));
    return async (ctx, next) => {
      ctx.session = {};
      const propSessions = await Promise.all(props.map(async (prop) => {
        const { initial, storage, getSessionKey, custom } = defaults[prop];
        const s = new PropertySession(storage, ctx.session, prop, initial);
        const key = await getSessionKey(ctx);
        await s.init(key, { custom, lazy: false });
        return s;
      }));
      await next();
      if (ctx.session == null)
        propSessions.forEach((s) => s.delete());
      await Promise.all(propSessions.map((s) => s.finish()));
    };
  }
  function lazySession(options = {}) {
    if (options.type !== undefined && options.type !== "single") {
      throw new Error("Cannot use lazy multi sessions!");
    }
    const { initial, storage, getSessionKey, custom } = fillDefaults(options);
    return async (ctx, next) => {
      const propSession = new PropertySession(storage, ctx, "session", initial);
      const key = await getSessionKey(ctx);
      await propSession.init(key, { custom, lazy: true });
      await next();
      await propSession.finish();
    };
  }

  class PropertySession {
    constructor(storage, obj, prop, initial) {
      this.storage = storage;
      this.obj = obj;
      this.prop = prop;
      this.initial = initial;
      this.fetching = false;
      this.read = false;
      this.wrote = false;
    }
    load() {
      if (this.key === undefined) {
        return;
      }
      if (this.wrote) {
        return;
      }
      if (this.promise === undefined) {
        this.fetching = true;
        this.promise = Promise.resolve(this.storage.read(this.key)).then((val) => {
          var _a;
          this.fetching = false;
          if (this.wrote) {
            return this.value;
          }
          if (val !== undefined) {
            this.value = val;
            return val;
          }
          val = (_a = this.initial) === null || _a === undefined ? undefined : _a.call(this);
          if (val !== undefined) {
            this.wrote = true;
            this.value = val;
          }
          return val;
        });
      }
      return this.promise;
    }
    async init(key, opts) {
      this.key = key;
      if (!opts.lazy)
        await this.load();
      Object.defineProperty(this.obj, this.prop, {
        enumerable: true,
        get: () => {
          if (key === undefined) {
            const msg = undef("access", opts);
            throw new Error(msg);
          }
          this.read = true;
          if (!opts.lazy || this.wrote)
            return this.value;
          this.load();
          return this.fetching ? this.promise : this.value;
        },
        set: (v) => {
          if (key === undefined) {
            const msg = undef("assign", opts);
            throw new Error(msg);
          }
          this.wrote = true;
          this.fetching = false;
          this.value = v;
        }
      });
    }
    delete() {
      Object.assign(this.obj, { [this.prop]: undefined });
    }
    async finish() {
      if (this.key !== undefined) {
        if (this.read)
          await this.load();
        if (this.read || this.wrote) {
          const value = await this.value;
          if (value == null)
            await this.storage.delete(this.key);
          else
            await this.storage.write(this.key, value);
        }
      }
    }
  }
  function fillDefaults(opts = {}) {
    let { prefix = "", getSessionKey = defaultGetSessionKey, initial, storage } = opts;
    if (storage == null) {
      debug("Storing session data in memory, all data will be lost when the bot restarts.");
      storage = new MemorySessionStorage;
    }
    const custom = getSessionKey !== defaultGetSessionKey;
    return {
      initial,
      storage,
      getSessionKey: async (ctx) => {
        const key = await getSessionKey(ctx);
        return key === undefined ? undefined : prefix + key;
      },
      custom
    };
  }
  function defaultGetSessionKey(ctx) {
    var _a;
    return (_a = ctx.chatId) === null || _a === undefined ? undefined : _a.toString();
  }
  function undef(op, opts) {
    const { lazy = false, custom } = opts;
    const reason = custom ? "the custom `getSessionKey` function returned undefined for this update" : "this update does not belong to a chat, so the session key is undefined";
    return `Cannot ${op} ${lazy ? "lazy " : ""}session data because ${reason}!`;
  }
  function isEnhance(value) {
    return value === undefined || typeof value === "object" && value !== null && "__d" in value;
  }
  function enhanceStorage(options) {
    let { storage, millisecondsToLive, migrations } = options;
    storage = compatStorage(storage);
    if (millisecondsToLive !== undefined) {
      storage = timeoutStorage(storage, millisecondsToLive);
    }
    if (migrations !== undefined) {
      storage = migrationStorage(storage, migrations);
    }
    return wrapStorage(storage);
  }
  function compatStorage(storage) {
    return {
      read: async (k) => {
        const v = await storage.read(k);
        return isEnhance(v) ? v : { __d: v };
      },
      write: (k, v) => storage.write(k, v),
      delete: (k) => storage.delete(k)
    };
  }
  function timeoutStorage(storage, millisecondsToLive) {
    const ttlStorage = {
      read: async (k) => {
        const value = await storage.read(k);
        if (value === undefined)
          return;
        if (value.e === undefined) {
          await ttlStorage.write(k, value);
          return value;
        }
        if (value.e < Date.now()) {
          await ttlStorage.delete(k);
          return;
        }
        return value;
      },
      write: async (k, v) => {
        v.e = addExpiryDate(v, millisecondsToLive).expires;
        await storage.write(k, v);
      },
      delete: (k) => storage.delete(k)
    };
    return ttlStorage;
  }
  function migrationStorage(storage, migrations) {
    const versions = Object.keys(migrations).map((v) => parseInt(v)).sort((a, b) => a - b);
    const count = versions.length;
    if (count === 0)
      throw new Error("No migrations given!");
    const earliest = versions[0];
    const last = count - 1;
    const latest = versions[last];
    const index = new Map;
    versions.forEach((v, i) => index.set(v, i));
    function nextAfter(current) {
      let i = last;
      while (current <= versions[i])
        i--;
      return i;
    }
    return {
      read: async (k) => {
        var _a;
        const val = await storage.read(k);
        if (val === undefined)
          return val;
        let { __d: value, v: current = earliest - 1 } = val;
        let i = 1 + ((_a = index.get(current)) !== null && _a !== undefined ? _a : nextAfter(current));
        for (;i < count; i++)
          value = migrations[versions[i]](value);
        return { ...val, v: latest, __d: value };
      },
      write: (k, v) => storage.write(k, { v: latest, ...v }),
      delete: (k) => storage.delete(k)
    };
  }
  function wrapStorage(storage) {
    return {
      read: (k) => Promise.resolve(storage.read(k)).then((v) => v === null || v === undefined ? undefined : v.__d),
      write: (k, v) => storage.write(k, { __d: v }),
      delete: (k) => storage.delete(k)
    };
  }

  class MemorySessionStorage {
    constructor(timeToLive) {
      this.timeToLive = timeToLive;
      this.storage = new Map;
    }
    read(key) {
      const value = this.storage.get(key);
      if (value === undefined)
        return;
      if (value.expires !== undefined && value.expires < Date.now()) {
        this.delete(key);
        return;
      }
      return value.session;
    }
    readAll() {
      return this.readAllValues();
    }
    readAllKeys() {
      return Array.from(this.storage.keys());
    }
    readAllValues() {
      return Array.from(this.storage.keys()).map((key) => this.read(key)).filter((value) => value !== undefined);
    }
    readAllEntries() {
      return Array.from(this.storage.keys()).map((key) => [key, this.read(key)]).filter((pair) => pair[1] !== undefined);
    }
    has(key) {
      return this.storage.has(key);
    }
    write(key, value) {
      this.storage.set(key, addExpiryDate(value, this.timeToLive));
    }
    delete(key) {
      this.storage.delete(key);
    }
  }
  exports.MemorySessionStorage = MemorySessionStorage;
  function addExpiryDate(value, ttl) {
    if (ttl !== undefined && ttl < Infinity) {
      const now = Date.now();
      return { session: value, expires: now + ttl };
    } else {
      return { session: value };
    }
  }
});

// node_modules/grammy/out/convenience/frameworks.js
var require_frameworks = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.adapters = undefined;
  var SECRET_HEADER = "X-Telegram-Bot-Api-Secret-Token";
  var SECRET_HEADER_LOWERCASE = SECRET_HEADER.toLowerCase();
  var WRONG_TOKEN_ERROR = "secret token is wrong";
  var ok = () => new Response(null, { status: 200 });
  var okJson = (json) => new Response(json, {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
  var unauthorized = () => new Response('"unauthorized"', {
    status: 401,
    statusText: WRONG_TOKEN_ERROR
  });
  var awsLambda = (event, _context, callback) => ({
    get update() {
      var _a;
      return JSON.parse((_a = event.body) !== null && _a !== undefined ? _a : "{}");
    },
    header: event.headers[SECRET_HEADER],
    end: () => callback(null, { statusCode: 200 }),
    respond: (json) => callback(null, {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: json
    }),
    unauthorized: () => callback(null, { statusCode: 401 })
  });
  var awsLambdaAsync = (event, _context) => {
    let resolveResponse;
    return {
      get update() {
        var _a;
        return JSON.parse((_a = event.body) !== null && _a !== undefined ? _a : "{}");
      },
      header: event.headers[SECRET_HEADER],
      end: () => resolveResponse({ statusCode: 200 }),
      respond: (json) => resolveResponse({
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: json
      }),
      unauthorized: () => resolveResponse({ statusCode: 401 }),
      handlerReturn: new Promise((res) => resolveResponse = res)
    };
  };
  var azure = (context, request) => {
    var _a, _b;
    return {
      get update() {
        return request.body;
      },
      header: (_b = (_a = context.res) === null || _a === undefined ? undefined : _a.headers) === null || _b === undefined ? undefined : _b[SECRET_HEADER],
      end: () => context.res = {
        status: 200,
        body: ""
      },
      respond: (json) => {
        var _a2, _b2, _c, _d;
        (_b2 = (_a2 = context.res) === null || _a2 === undefined ? undefined : _a2.set) === null || _b2 === undefined || _b2.call(_a2, "Content-Type", "application/json");
        (_d = (_c = context.res) === null || _c === undefined ? undefined : _c.send) === null || _d === undefined || _d.call(_c, json);
      },
      unauthorized: () => {
        var _a2, _b2;
        (_b2 = (_a2 = context.res) === null || _a2 === undefined ? undefined : _a2.send) === null || _b2 === undefined || _b2.call(_a2, 401, WRONG_TOKEN_ERROR);
      }
    };
  };
  var azureV4 = (request) => {
    let resolveResponse;
    return {
      get update() {
        return request.json();
      },
      header: request.headers.get(SECRET_HEADER) || undefined,
      end: () => resolveResponse({ status: 204 }),
      respond: (json) => resolveResponse({ jsonBody: json }),
      unauthorized: () => resolveResponse({ status: 401, body: WRONG_TOKEN_ERROR }),
      handlerReturn: new Promise((resolve) => resolveResponse = resolve)
    };
  };
  var bun = (request) => {
    let resolveResponse;
    return {
      get update() {
        return request.json();
      },
      header: request.headers.get(SECRET_HEADER) || undefined,
      end: () => {
        resolveResponse(ok());
      },
      respond: (json) => {
        resolveResponse(okJson(json));
      },
      unauthorized: () => {
        resolveResponse(unauthorized());
      },
      handlerReturn: new Promise((res) => resolveResponse = res)
    };
  };
  var cloudflare = (event) => {
    let resolveResponse;
    event.respondWith(new Promise((resolve) => {
      resolveResponse = resolve;
    }));
    return {
      get update() {
        return event.request.json();
      },
      header: event.request.headers.get(SECRET_HEADER) || undefined,
      end: () => {
        resolveResponse(ok());
      },
      respond: (json) => {
        resolveResponse(okJson(json));
      },
      unauthorized: () => {
        resolveResponse(unauthorized());
      }
    };
  };
  var cloudflareModule = (request) => {
    let resolveResponse;
    return {
      get update() {
        return request.json();
      },
      header: request.headers.get(SECRET_HEADER) || undefined,
      end: () => {
        resolveResponse(ok());
      },
      respond: (json) => {
        resolveResponse(okJson(json));
      },
      unauthorized: () => {
        resolveResponse(unauthorized());
      },
      handlerReturn: new Promise((res) => resolveResponse = res)
    };
  };
  var express = (req, res) => ({
    get update() {
      return req.body;
    },
    header: req.header(SECRET_HEADER),
    end: () => res.end(),
    respond: (json) => {
      res.set("Content-Type", "application/json");
      res.send(json);
    },
    unauthorized: () => {
      res.status(401).send(WRONG_TOKEN_ERROR);
    }
  });
  var fastify = (request, reply) => ({
    get update() {
      return request.body;
    },
    header: request.headers[SECRET_HEADER_LOWERCASE],
    end: () => reply.send(""),
    respond: (json) => reply.headers({ "Content-Type": "application/json" }).send(json),
    unauthorized: () => reply.code(401).send(WRONG_TOKEN_ERROR)
  });
  var hono = (c) => {
    let resolveResponse;
    return {
      get update() {
        return c.req.json();
      },
      header: c.req.header(SECRET_HEADER),
      end: () => {
        resolveResponse(c.body(""));
      },
      respond: (json) => {
        resolveResponse(c.json(json));
      },
      unauthorized: () => {
        c.status(401);
        resolveResponse(c.body(""));
      },
      handlerReturn: new Promise((res) => resolveResponse = res)
    };
  };
  var http = (req, res) => {
    const secretHeaderFromRequest = req.headers[SECRET_HEADER_LOWERCASE];
    return {
      get update() {
        return new Promise((resolve, reject) => {
          const chunks = [];
          req.on("data", (chunk) => chunks.push(chunk)).once("end", () => {
            const raw = Buffer.concat(chunks).toString("utf-8");
            try {
              resolve(JSON.parse(raw));
            } catch (err) {
              reject(err);
            }
          }).once("error", reject);
        });
      },
      header: Array.isArray(secretHeaderFromRequest) ? secretHeaderFromRequest[0] : secretHeaderFromRequest,
      end: () => res.end(),
      respond: (json) => res.writeHead(200, { "Content-Type": "application/json" }).end(json),
      unauthorized: () => res.writeHead(401).end(WRONG_TOKEN_ERROR)
    };
  };
  var koa = (ctx) => ({
    get update() {
      return ctx.request.body;
    },
    header: ctx.get(SECRET_HEADER) || undefined,
    end: () => {
      ctx.body = "";
    },
    respond: (json) => {
      ctx.set("Content-Type", "application/json");
      ctx.response.body = json;
    },
    unauthorized: () => {
      ctx.status = 401;
    }
  });
  var nextJs = (request, response) => ({
    get update() {
      return request.body;
    },
    header: request.headers[SECRET_HEADER_LOWERCASE],
    end: () => response.end(),
    respond: (json) => response.status(200).json(json),
    unauthorized: () => response.status(401).send(WRONG_TOKEN_ERROR)
  });
  var nhttp = (rev) => ({
    get update() {
      return rev.body;
    },
    header: rev.headers.get(SECRET_HEADER) || undefined,
    end: () => rev.response.sendStatus(200),
    respond: (json) => rev.response.status(200).send(json),
    unauthorized: () => rev.response.status(401).send(WRONG_TOKEN_ERROR)
  });
  var oak = (ctx) => ({
    get update() {
      return ctx.request.body.json();
    },
    header: ctx.request.headers.get(SECRET_HEADER) || undefined,
    end: () => {
      ctx.response.status = 200;
    },
    respond: (json) => {
      ctx.response.type = "json";
      ctx.response.body = json;
    },
    unauthorized: () => {
      ctx.response.status = 401;
    }
  });
  var serveHttp = (requestEvent) => ({
    get update() {
      return requestEvent.request.json();
    },
    header: requestEvent.request.headers.get(SECRET_HEADER) || undefined,
    end: () => requestEvent.respondWith(ok()),
    respond: (json) => requestEvent.respondWith(okJson(json)),
    unauthorized: () => requestEvent.respondWith(unauthorized())
  });
  var stdHttp = (req) => {
    let resolveResponse;
    return {
      get update() {
        return req.json();
      },
      header: req.headers.get(SECRET_HEADER) || undefined,
      end: () => {
        if (resolveResponse)
          resolveResponse(ok());
      },
      respond: (json) => {
        if (resolveResponse)
          resolveResponse(okJson(json));
      },
      unauthorized: () => {
        if (resolveResponse)
          resolveResponse(unauthorized());
      },
      handlerReturn: new Promise((res) => resolveResponse = res)
    };
  };
  var sveltekit = ({ request }) => {
    let resolveResponse;
    return {
      get update() {
        return request.json();
      },
      header: request.headers.get(SECRET_HEADER) || undefined,
      end: () => {
        if (resolveResponse)
          resolveResponse(ok());
      },
      respond: (json) => {
        if (resolveResponse)
          resolveResponse(okJson(json));
      },
      unauthorized: () => {
        if (resolveResponse)
          resolveResponse(unauthorized());
      },
      handlerReturn: new Promise((res) => resolveResponse = res)
    };
  };
  var worktop = (req, res) => {
    var _a;
    return {
      get update() {
        return req.json();
      },
      header: (_a = req.headers.get(SECRET_HEADER)) !== null && _a !== undefined ? _a : undefined,
      end: () => res.end(null),
      respond: (json) => res.send(200, json),
      unauthorized: () => res.send(401, WRONG_TOKEN_ERROR)
    };
  };
  var elysia = (ctx) => {
    let resolveResponse;
    return {
      get update() {
        return ctx.body;
      },
      header: ctx.headers[SECRET_HEADER_LOWERCASE],
      end() {
        resolveResponse("");
      },
      respond(json) {
        ctx.set.headers["content-type"] = "application/json";
        resolveResponse(json);
      },
      unauthorized() {
        ctx.set.status = 401;
        resolveResponse("");
      },
      handlerReturn: new Promise((res) => resolveResponse = res)
    };
  };
  exports.adapters = {
    "aws-lambda": awsLambda,
    "aws-lambda-async": awsLambdaAsync,
    azure,
    "azure-v4": azureV4,
    bun,
    cloudflare,
    "cloudflare-mod": cloudflareModule,
    elysia,
    express,
    fastify,
    hono,
    http,
    https: http,
    koa,
    "next-js": nextJs,
    nhttp,
    oak,
    serveHttp,
    "std/http": stdHttp,
    sveltekit,
    worktop
  };
});

// node_modules/grammy/out/convenience/webhook.js
var require_webhook = __commonJS((exports) => {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.webhookCallback = webhookCallback;
  var platform_node_js_1 = require_platform_node();
  var frameworks_js_1 = require_frameworks();
  var debugErr = (0, platform_node_js_1.debug)("grammy:error");
  var callbackAdapter = (update, callback, header, unauthorized = () => callback('"unauthorized"')) => ({
    update: Promise.resolve(update),
    respond: callback,
    header,
    unauthorized
  });
  var adapters = { ...frameworks_js_1.adapters, callback: callbackAdapter };
  function compareSecretToken(header, token) {
    if (token === undefined) {
      return true;
    }
    if (header === undefined) {
      return false;
    }
    const encoder = new TextEncoder;
    const headerBytes = encoder.encode(header);
    const tokenBytes = encoder.encode(token);
    if (headerBytes.length !== tokenBytes.length) {
      return false;
    }
    let hasDifference = 0;
    for (let i = 0;i < tokenBytes.length; i++) {
      const headerByte = i < headerBytes.length ? headerBytes[i] : 0;
      const tokenByte = tokenBytes[i];
      hasDifference |= headerByte ^ tokenByte;
    }
    return hasDifference === 0;
  }
  function webhookCallback(bot, adapter = platform_node_js_1.defaultAdapter, onTimeout, timeoutMilliseconds, secretToken) {
    if (bot.isRunning()) {
      throw new Error("Bot is already running via long polling, the webhook setup won't receive any updates!");
    } else {
      bot.start = () => {
        throw new Error("You already started the bot via webhooks, calling `bot.start()` starts the bot with long polling and this will prevent your webhook setup from receiving any updates!");
      };
    }
    const { onTimeout: timeout = "throw", timeoutMilliseconds: ms = 1e4, secretToken: token } = typeof onTimeout === "object" ? onTimeout : { onTimeout, timeoutMilliseconds, secretToken };
    let initialized = false;
    const server = typeof adapter === "string" ? adapters[adapter] : adapter;
    return async (...args) => {
      var _a;
      const handler = server(...args);
      if (!initialized) {
        await bot.init();
        initialized = true;
      }
      if (!compareSecretToken(handler.header, token)) {
        await handler.unauthorized();
        return handler.handlerReturn;
      }
      let usedWebhookReply = false;
      const webhookReplyEnvelope = {
        async send(json) {
          usedWebhookReply = true;
          await handler.respond(json);
        }
      };
      await timeoutIfNecessary(bot.handleUpdate(await handler.update, webhookReplyEnvelope), typeof timeout === "function" ? () => timeout(...args) : timeout, ms);
      if (!usedWebhookReply)
        (_a = handler.end) === null || _a === undefined || _a.call(handler);
      return handler.handlerReturn;
    };
  }
  function timeoutIfNecessary(task, onTimeout, timeout) {
    if (timeout === Infinity)
      return task;
    return new Promise((resolve, reject) => {
      const handle = setTimeout(() => {
        debugErr(`Request timed out after ${timeout} ms`);
        if (onTimeout === "throw") {
          reject(new Error(`Request timed out after ${timeout} ms`));
        } else {
          if (typeof onTimeout === "function")
            onTimeout();
          resolve();
        }
        const now = Date.now();
        task.finally(() => {
          const diff = Date.now() - now;
          debugErr(`Request completed ${diff} ms after timeout!`);
        });
      }, timeout);
      task.then(resolve).catch(reject).finally(() => clearTimeout(handle));
    });
  }
});

// node_modules/grammy/out/mod.js
var require_mod = __commonJS((exports) => {
  var __createBinding = exports && exports.__createBinding || (Object.create ? function(o, m, k, k2) {
    if (k2 === undefined)
      k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() {
        return m[k];
      } };
    }
    Object.defineProperty(o, k2, desc);
  } : function(o, m, k, k2) {
    if (k2 === undefined)
      k2 = k;
    o[k2] = m[k];
  });
  var __exportStar = exports && exports.__exportStar || function(m, exports2) {
    for (var p in m)
      if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p))
        __createBinding(exports2, m, p);
  };
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.HttpError = exports.GrammyError = exports.Api = exports.matchFilter = exports.Composer = exports.Context = exports.InputFile = exports.BotError = exports.Bot = undefined;
  var bot_js_1 = require_bot();
  Object.defineProperty(exports, "Bot", { enumerable: true, get: function() {
    return bot_js_1.Bot;
  } });
  Object.defineProperty(exports, "BotError", { enumerable: true, get: function() {
    return bot_js_1.BotError;
  } });
  var types_js_1 = require_types();
  Object.defineProperty(exports, "InputFile", { enumerable: true, get: function() {
    return types_js_1.InputFile;
  } });
  var context_js_1 = require_context();
  Object.defineProperty(exports, "Context", { enumerable: true, get: function() {
    return context_js_1.Context;
  } });
  __exportStar(require_constants(), exports);
  __exportStar(require_inline_query(), exports);
  __exportStar(require_input_media(), exports);
  __exportStar(require_keyboard(), exports);
  __exportStar(require_session(), exports);
  __exportStar(require_webhook(), exports);
  var composer_js_1 = require_composer();
  Object.defineProperty(exports, "Composer", { enumerable: true, get: function() {
    return composer_js_1.Composer;
  } });
  var filter_js_1 = require_filter();
  Object.defineProperty(exports, "matchFilter", { enumerable: true, get: function() {
    return filter_js_1.matchFilter;
  } });
  var api_js_1 = require_api();
  Object.defineProperty(exports, "Api", { enumerable: true, get: function() {
    return api_js_1.Api;
  } });
  var error_js_1 = require_error();
  Object.defineProperty(exports, "GrammyError", { enumerable: true, get: function() {
    return error_js_1.GrammyError;
  } });
  Object.defineProperty(exports, "HttpError", { enumerable: true, get: function() {
    return error_js_1.HttpError;
  } });
});

// src/index.ts
import { writeFileSync as writeFileSync4, unlinkSync, existsSync as existsSync3, readFileSync as readFileSync3 } from "fs";
import { join as join4 } from "path";
import { homedir as homedir3 } from "os";

// src/config.ts
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, appendFileSync } from "fs";
import { join, dirname } from "path";
import { homedir } from "os";
var STATE_DIR = join(homedir(), ".claude", "channels", "telegram");
var PROJECTS_FILE = join(STATE_DIR, "projects.json");
var ACCESS_FILE = join(STATE_DIR, "access.json");
var ENV_FILE = join(STATE_DIR, ".env");
var LOG_DIR = join(STATE_DIR, "logs");
var LOG_FILE = join(LOG_DIR, "daemon.log");
function ensureDir(dir) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}
function loadBotToken() {
  try {
    const content = readFileSync(ENV_FILE, "utf8");
    for (const line of content.split(`
`)) {
      const match = line.match(/^TELEGRAM_BOT_TOKEN=(.+)$/);
      if (match)
        return match[1].trim();
    }
  } catch {}
  const envToken = process.env.TELEGRAM_BOT_TOKEN;
  if (envToken)
    return envToken;
  throw new Error(`Bot token not found. Set it in ${ENV_FILE} or TELEGRAM_BOT_TOKEN env var.`);
}
function loadDaemonConfig() {
  ensureDir(LOG_DIR);
  return {
    botToken: loadBotToken(),
    stateDir: STATE_DIR,
    projectsFile: PROJECTS_FILE,
    accessFile: ACCESS_FILE,
    logFile: LOG_FILE,
    sessionTimeoutMs: 60 * 60 * 1000,
    maxConcurrentSessions: 5
  };
}
function defaultProjects() {
  return {
    projects: {},
    defaults: {
      allowedTools: ["Read", "Glob", "Grep"],
      permissionMode: "default"
    }
  };
}
function loadProjects() {
  try {
    const content = readFileSync(PROJECTS_FILE, "utf8");
    return JSON.parse(content);
  } catch {
    return defaultProjects();
  }
}
function saveProjects(config) {
  ensureDir(STATE_DIR);
  const tmpFile = PROJECTS_FILE + ".tmp";
  writeFileSync(tmpFile, JSON.stringify(config, null, 2) + `
`);
  renameSync(tmpFile, PROJECTS_FILE);
}
function getProjectForGroup(groupId) {
  const projects = loadProjects();
  return projects.projects[groupId] ?? null;
}
function getDefaults() {
  const projects = loadProjects();
  return projects.defaults;
}
function defaultAccess() {
  return {
    dmPolicy: "pairing",
    allowFrom: [],
    groups: {},
    pending: {}
  };
}
function loadAccess() {
  try {
    const content = readFileSync(ACCESS_FILE, "utf8");
    return JSON.parse(content);
  } catch {
    return defaultAccess();
  }
}
function updateProjectConfig(groupId, key, value) {
  const projects = loadProjects();
  const project = projects.projects[groupId];
  if (!project)
    return false;
  project[key] = value;
  saveProjects(projects);
  return true;
}
function addAllowedTool(groupId, tool) {
  const projects = loadProjects();
  const project = projects.projects[groupId];
  if (!project)
    return false;
  if (!project.allowedTools.includes(tool)) {
    project.allowedTools.push(tool);
    saveProjects(projects);
  }
  return true;
}
function getInboxDir(groupId) {
  const dir = join(STATE_DIR, "inbox", groupId);
  ensureDir(dir);
  return dir;
}
function saveAccess(config) {
  ensureDir(STATE_DIR);
  const tmpFile = ACCESS_FILE + ".tmp";
  writeFileSync(tmpFile, JSON.stringify(config, null, 2) + `
`);
  renameSync(tmpFile, ACCESS_FILE);
}
function registerProject(groupId, name, path, senderId, permissionMode = "default") {
  const projects = loadProjects();
  projects.projects[groupId] = {
    name,
    path,
    allowedTools: ["Read", "Glob", "Grep", "Write", "Edit"],
    permissionMode,
    addedAt: new Date().toISOString()
  };
  saveProjects(projects);
  const access = loadAccess();
  access.groups[groupId] = {
    requireMention: false,
    allowFrom: [senderId],
    collaboratorMode: "auto",
    collaborators: [],
    adminUsers: [senderId]
  };
  if (!access.allowFrom.includes(senderId)) {
    access.allowFrom.push(senderId);
  }
  saveAccess(access);
}
function isGroupAdmin(groupId, userId) {
  const access = loadAccess();
  if (access.allowFrom.includes(userId))
    return true;
  const group = access.groups[groupId];
  return group?.adminUsers?.includes(userId) ?? false;
}
function addGroupCollaborator(groupId, userId) {
  const access = loadAccess();
  const group = access.groups[groupId];
  if (!group)
    return false;
  if (!group.collaborators)
    group.collaborators = [];
  if (group.collaborators.includes(userId))
    return true;
  group.collaborators.push(userId);
  saveAccess(access);
  return true;
}
function removeGroupCollaborator(groupId, userId) {
  const access = loadAccess();
  const group = access.groups[groupId];
  if (!group?.collaborators)
    return false;
  const idx = group.collaborators.indexOf(userId);
  if (idx === -1)
    return false;
  group.collaborators.splice(idx, 1);
  saveAccess(access);
  return true;
}
function setCollaboratorMode(groupId, mode) {
  const access = loadAccess();
  const group = access.groups[groupId];
  if (!group)
    return false;
  group.collaboratorMode = mode;
  saveAccess(access);
  return true;
}
function hasClaudeAccess(groupId, userId) {
  const access = loadAccess();
  if (access.allowFrom.includes(userId))
    return true;
  const group = access.groups[groupId];
  if (!group)
    return false;
  if (group.allowFrom.includes(userId))
    return true;
  if (group.collaborators?.includes(userId))
    return true;
  return false;
}

class Logger {
  logFile;
  constructor(logFile) {
    this.logFile = logFile;
    ensureDir(dirname(logFile));
  }
  write(level, message) {
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] [${level}] ${message}
`;
    try {
      appendFileSync(this.logFile, line);
    } catch {
      process.stderr.write(line);
    }
  }
  info(message) {
    this.write("INFO", message);
  }
  warn(message) {
    this.write("WARN", message);
  }
  error(message) {
    this.write("ERROR", message);
  }
  debug(message) {
    this.write("DEBUG", message);
  }
}

// src/telegram-router.ts
var import_grammy2 = __toESM(require_mod(), 1);

// src/session-manager.ts
var {spawn } = globalThis.Bun;

// src/stream-parser.ts
async function* parseStream(stdout) {
  const reader = stdout.getReader();
  const decoder = new TextDecoder;
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done)
        break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(`
`);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed)
          continue;
        try {
          yield JSON.parse(trimmed);
        } catch {}
      }
    }
    if (buffer.trim()) {
      try {
        yield JSON.parse(buffer.trim());
      } catch {}
    }
  } finally {
    reader.releaseLock();
  }
}
function extractText(event) {
  const textBlocks = event.message.content.filter((block) => block.type === "text");
  return textBlocks.map((block) => block.text).join("");
}
function extractQuestion(event) {
  const toolUseBlocks = event.message.content.filter((block) => block.type === "tool_use" && block.name === "AskUserQuestion");
  if (toolUseBlocks.length === 0)
    return null;
  const toolInput = toolUseBlocks[0].input;
  const questions = toolInput.questions;
  if (!questions || questions.length === 0)
    return null;
  return questions[0];
}
function extractToolUse(event) {
  const toolUseBlocks = event.message.content.filter((block) => block.type === "tool_use");
  return toolUseBlocks[0] ?? null;
}
function isResult(event) {
  return event.type === "result";
}
function isAssistantMessage(event) {
  return event.type === "assistant";
}
function extractSessionId(event) {
  return event.session_id;
}
function formatToolStatus(toolUse) {
  const name = toolUse.name;
  const input = toolUse.input;
  switch (name) {
    case "Bash": {
      const cmd = input.command ?? "";
      const shortCmd = cmd.length > 60 ? cmd.slice(0, 57) + "..." : cmd;
      return `Running: <code>${escapeHtml(shortCmd)}</code>`;
    }
    case "Read":
      return `Reading: <code>${escapeHtml(String(input.file_path))}</code>`;
    case "Write":
      return `Writing: <code>${escapeHtml(String(input.file_path))}</code>`;
    case "Edit":
      return `Editing: <code>${escapeHtml(String(input.file_path))}</code>`;
    case "Glob":
      return `Searching: <code>${escapeHtml(String(input.pattern))}</code>`;
    case "Grep":
      return `Searching for: <code>${escapeHtml(String(input.pattern))}</code>`;
    case "Agent":
      return `Spawning agent: <code>${escapeHtml(String(input.subagent_type ?? input.description ?? name))}</code>`;
    case "Skill":
      return `Running: <code>/${escapeHtml(String(input.skill ?? ""))}</code>`;
    default:
      return `Using: <code>${escapeHtml(name)}</code>`;
  }
}
function markdownToTelegramHtml(text) {
  const codeBlocks = [];
  let result = text.replace(/```(\w*)\n([\s\S]*?)```/g, (_match, lang, code) => {
    const idx = codeBlocks.length;
    const langAttr = lang ? ` class="language-${lang}"` : "";
    codeBlocks.push(`<pre><code${langAttr}>${escapeHtml(code.trimEnd())}</code></pre>`);
    return `\x00CODEBLOCK_${idx}\x00`;
  });
  const inlineCodes = [];
  result = result.replace(/`([^`\n]+)`/g, (_match, code) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${escapeHtml(code)}</code>`);
    return `\x00INLINE_${idx}\x00`;
  });
  result = escapeHtml(result);
  result = result.replace(/^#\s+(.+)$/gm, `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
<b>\uD83D\uDCCC $1</b>
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501`);
  result = result.replace(/^##\s+(.+)$/gm, `
<b>\u25B8 $1</b>
\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500`);
  result = result.replace(/^###\s+(.+)$/gm, `
<b>\u2022 $1</b>`);
  result = result.replace(/^#{4,6}\s+(.+)$/gm, "<b>$1</b>");
  result = result.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  result = result.replace(/(?<!\w)_([^_\n]+?)_(?!\w)/g, "<i>$1</i>");
  result = result.replace(/~~(.+?)~~/g, "<s>$1</s>");
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  result = result.replace(/(?<!\w)(\/[a-z][a-z0-9_-]*)(?!\w)/g, "<code>$1</code>");
  result = result.replace(/^[\t ]*[-*]\s+(.+)$/gm, "  \u2022 $1");
  result = result.replace(/^[\t ]*(\d+)\.\s+(.+)$/gm, "  $1. $2");
  result = result.replace(/^---+$/gm, "");
  result = result.replace(/\n{3,}/g, `

`);
  result = result.replace(/\x00INLINE_(\d+)\x00/g, (_match, idx) => inlineCodes[parseInt(idx)]);
  result = result.replace(/\x00CODEBLOCK_(\d+)\x00/g, (_match, idx) => codeBlocks[parseInt(idx)]);
  return result.trim();
}
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function stripHtml(html) {
  return html.replace(/<br\s*\/?>/gi, `
`).replace(/<\/?[^>]+(>|$)/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
}
function chunkText(text, maxLen = 4096) {
  if (text.length <= maxLen)
    return [text];
  const chunks = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= maxLen) {
      chunks.push(remaining);
      break;
    }
    let splitAt = remaining.lastIndexOf(`

`, maxLen);
    if (splitAt < maxLen * 0.3) {
      splitAt = remaining.lastIndexOf(`
`, maxLen);
    }
    if (splitAt < maxLen * 0.3) {
      splitAt = maxLen;
    }
    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt).trimStart();
  }
  return chunks;
}

// src/session-discovery.ts
import { readdirSync, statSync, readFileSync as readFileSync2, writeFileSync as writeFileSync2, existsSync as existsSync2, renameSync as renameSync2 } from "fs";
import { join as join2 } from "path";
import { homedir as homedir2 } from "os";
var CLAUDE_PROJECTS_DIR = join2(homedir2(), ".claude", "projects");
var SESSION_HISTORY_FILE = join2(homedir2(), ".claude", "channels", "telegram", "session-history.json");
function pathToMangled(projectPath) {
  return projectPath.replace(/\//g, "-");
}
function discoverDiskSessions(projectPath) {
  const mangled = pathToMangled(projectPath);
  const sessionsDir = join2(CLAUDE_PROJECTS_DIR, mangled);
  if (!existsSync2(sessionsDir))
    return [];
  try {
    const entries = readdirSync(sessionsDir);
    const sessions = [];
    for (const entry of entries) {
      if (!entry.endsWith(".jsonl"))
        continue;
      const sessionId = entry.replace(".jsonl", "");
      const fullPath = join2(sessionsDir, entry);
      try {
        const stat = statSync(fullPath);
        sessions.push({
          sessionId,
          shortId: sessionId.slice(0, 8),
          projectPath,
          source: "disk",
          isRunning: false,
          lastModified: stat.mtimeMs
        });
      } catch {}
    }
    sessions.sort((a, b) => b.lastModified - a.lastModified);
    return sessions;
  } catch {
    return [];
  }
}
function detectTerminalSessions() {
  try {
    const result = Bun.spawnSync(["ps", "aux"], { stdout: "pipe" });
    const output = result.stdout.toString();
    const sessions = [];
    for (const line of output.split(`
`)) {
      if (line.includes("claude") && !line.includes("-p ") && !line.includes("grep") && !line.includes("bun run src/index")) {
        const parts = line.trim().split(/\s+/);
        const pid = parseInt(parts[1]);
        if (isNaN(pid))
          continue;
        try {
          const lsofResult = Bun.spawnSync(["lsof", "-p", String(pid), "-d", "cwd", "-Fn"], { stdout: "pipe" });
          const lsofOutput = lsofResult.stdout.toString();
          const cwdMatch = lsofOutput.match(/n(\/[^\n]+)/);
          const cwd = cwdMatch ? cwdMatch[1] : "unknown";
          sessions.push({ pid, cwd, args: parts.slice(10).join(" ") });
        } catch {
          sessions.push({ pid, cwd: "unknown", args: parts.slice(10).join(" ") });
        }
      }
    }
    return sessions;
  } catch {
    return [];
  }
}
function resolveShortId(shortId, projectPath) {
  const diskSessions = discoverDiskSessions(projectPath);
  const matches = diskSessions.filter((s) => s.sessionId.startsWith(shortId));
  if (matches.length === 1)
    return matches[0].sessionId;
  if (matches.length > 1)
    return null;
  return null;
}
function loadHistoryFile() {
  try {
    const content = readFileSync2(SESSION_HISTORY_FILE, "utf8");
    return JSON.parse(content);
  } catch {
    return { version: 1, groups: {} };
  }
}
function saveHistoryFile(history) {
  const tmpFile = SESSION_HISTORY_FILE + ".tmp";
  writeFileSync2(tmpFile, JSON.stringify(history, null, 2) + `
`);
  renameSync2(tmpFile, SESSION_HISTORY_FILE);
}
function loadSessionHistory(groupId) {
  const history = loadHistoryFile();
  return history.groups[groupId] ?? [];
}
function appendSessionHistory(groupId, entry) {
  const history = loadHistoryFile();
  if (!history.groups[groupId]) {
    history.groups[groupId] = [];
  }
  history.groups[groupId].push(entry);
  if (history.groups[groupId].length > 50) {
    history.groups[groupId] = history.groups[groupId].slice(-50);
  }
  saveHistoryFile(history);
}
function getAllLastSessions() {
  const history = loadHistoryFile();
  const result = {};
  for (const [groupId, entries] of Object.entries(history.groups)) {
    if (entries.length > 0) {
      result[groupId] = entries[entries.length - 1].sessionId;
    }
  }
  return result;
}
function formatRelativeTime(timestampMs) {
  const diffMs = Date.now() - timestampMs;
  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0)
    return `${days}d ago`;
  if (hours > 0)
    return `${hours}h ago`;
  if (minutes > 0)
    return `${minutes}m ago`;
  return `${seconds}s ago`;
}

// src/types.ts
var BLOCKED_PATTERNS = [
  "rm -rf /",
  "rm -rf ~",
  "rm -rf $HOME",
  "sudo rm",
  "mkfs",
  "dd if=",
  ":(){:|:&};:",
  "chmod -R 777 /",
  "git push --force origin main",
  "git push --force origin master",
  "git reset --hard",
  "DROP TABLE",
  "DROP DATABASE",
  "truncate",
  "> /dev/sda"
];

// src/session-manager.ts
class SessionManager {
  sessions = new Map;
  processes = new Map;
  callbacks;
  logger;
  sessionTimeoutMs;
  cleanupInterval = null;
  constructor(callbacks, logger, sessionTimeoutMs = 3600000) {
    this.callbacks = callbacks;
    this.logger = logger;
    this.sessionTimeoutMs = sessionTimeoutMs;
  }
  restoreSessions() {
    const lastSessions = getAllLastSessions();
    let restored = 0;
    for (const [groupId, sessionId] of Object.entries(lastSessions)) {
      const project = getProjectForGroup(groupId);
      if (project) {
        this.sessions.set(groupId, {
          sessionId,
          projectPath: project.path,
          groupId,
          lastActivity: Date.now(),
          isRunning: false,
          messageQueue: []
        });
        restored++;
      }
    }
    if (restored > 0) {
      this.logger.info(`Restored ${restored} session(s) from history`);
    }
  }
  startCleanup() {
    this.cleanupInterval = setInterval(() => this.cleanupIdleSessions(), 60000);
  }
  stopCleanup() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
  isDangerous(message) {
    const lower = message.toLowerCase();
    return BLOCKED_PATTERNS.some((pattern) => lower.includes(pattern.toLowerCase()));
  }
  async handleMessage(groupId, message) {
    const session = this.sessions.get(groupId);
    if (this.isDangerous(message.text)) {
      await this.callbacks.onError(groupId, "Blocked: message contains a dangerous command pattern.");
      return;
    }
    if (session?.isRunning) {
      session.messageQueue.push(message);
      this.logger.info(`Queued message for ${groupId} (${session.messageQueue.length} in queue)`);
      return;
    }
    await this.runSession(groupId, message.text);
  }
  async runSession(groupId, userMessage) {
    const project = getProjectForGroup(groupId);
    const defaults = getDefaults();
    const projectPath = project?.path ?? process.cwd();
    const allowedTools = project?.allowedTools ?? defaults.allowedTools;
    const permissionMode = project?.permissionMode ?? defaults.permissionMode;
    let session = this.sessions.get(groupId);
    if (!session) {
      session = {
        sessionId: null,
        projectPath,
        groupId,
        lastActivity: Date.now(),
        isRunning: false,
        messageQueue: []
      };
      this.sessions.set(groupId, session);
    }
    session.isRunning = true;
    session.lastActivity = Date.now();
    const args = [
      "claude",
      "-p",
      userMessage,
      "--output-format",
      "stream-json",
      "--verbose",
      "--allowedTools",
      allowedTools.join(","),
      "--permission-mode",
      permissionMode
    ];
    if (session.sessionId) {
      args.push("--resume", session.sessionId);
    }
    this.logger.info(`Spawning Claude session for ${groupId}: ${projectPath}`);
    this.logger.debug(`Args: ${args.join(" ")}`);
    try {
      const proc = spawn(args, {
        stdout: "pipe",
        stderr: "pipe",
        cwd: projectPath,
        env: { ...process.env }
      });
      this.processes.set(groupId, proc);
      this.processStderr(groupId, proc.stderr);
      await this.processStream(groupId, proc.stdout, session);
      const exitCode = await proc.exited;
      this.logger.info(`Claude session for ${groupId} exited with code ${exitCode}`);
      if (exitCode !== 0) {
        await this.callbacks.onError(groupId, `Claude process exited with code ${exitCode}`);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      this.logger.error(`Session error for ${groupId}: ${errorMsg}`);
      await this.callbacks.onError(groupId, `Session error: ${errorMsg}`);
    } finally {
      session.isRunning = false;
      this.processes.delete(groupId);
      if (session.sessionId) {
        try {
          appendSessionHistory(groupId, {
            sessionId: session.sessionId,
            projectPath: session.projectPath,
            startedAt: new Date(session.lastActivity).toISOString(),
            endedAt: new Date().toISOString(),
            source: "daemon"
          });
        } catch (error) {
          this.logger.error(`Failed to record session history: ${error}`);
        }
      }
      await this.autoCommit(groupId, session.projectPath, userMessage);
      this.callbacks.onSessionEnd(groupId, session.sessionId);
      if (session.messageQueue.length > 0) {
        const nextMessage = session.messageQueue.shift();
        this.logger.info(`Processing queued message for ${groupId}`);
        await this.runSession(groupId, nextMessage.text);
      }
    }
  }
  async processStream(groupId, stdout, session) {
    let accumulatedText = "";
    let lastResultText = "";
    let lastStatusUpdate = 0;
    for await (const event of parseStream(stdout)) {
      session.lastActivity = Date.now();
      if (isResult(event)) {
        session.sessionId = extractSessionId(event);
        const textToSend = event.result || accumulatedText;
        if (textToSend) {
          lastResultText = textToSend;
          const chunks = chunkText(textToSend);
          for (const chunk of chunks) {
            await this.callbacks.onText(groupId, chunk);
          }
          accumulatedText = "";
        }
        if (event.usage) {
          this.logger.info(`Usage for ${groupId}: ${event.usage.input_tokens} in / ${event.usage.output_tokens} out`);
        }
      } else if (isAssistantMessage(event)) {
        const question = extractQuestion(event);
        if (question) {
          this.logger.info(`Question detected for ${groupId}: ${question.question}`);
          const answer = await this.callbacks.onQuestion(groupId, question);
          if (answer) {
            session.messageQueue.unshift({
              text: answer,
              chatId: parseInt(groupId),
              messageId: 0,
              fromId: 0,
              timestamp: Date.now()
            });
            this.logger.info(`Queued answer for ${groupId}: ${answer}`);
          }
          continue;
        }
        const text = extractText(event);
        if (text) {
          accumulatedText += text;
        }
        const toolUse = extractToolUse(event);
        if (toolUse && Date.now() - lastStatusUpdate > 3000) {
          const status = formatToolStatus(toolUse);
          await this.callbacks.onStatus(groupId, status);
          lastStatusUpdate = Date.now();
        }
      }
    }
    if (accumulatedText || lastResultText) {
      try {
        const { appendFileSync: appendFileSync2, mkdirSync: mkdirSync2, existsSync: existsSync3 } = __require("fs");
        const { join: join3 } = __require("path");
        const { homedir: homedir3 } = __require("os");
        const transcriptDir = join3(homedir3(), ".claude", "channels", "telegram", "transcripts", groupId);
        if (!existsSync3(transcriptDir))
          mkdirSync2(transcriptDir, { recursive: true });
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const transcriptFile = join3(transcriptDir, `${timestamp}.md`);
        const content = [
          `# Session Transcript`,
          `- Group: ${groupId}`,
          `- Session: ${session.sessionId ?? "none"}`,
          `- Time: ${new Date().toISOString()}`,
          ``,
          `## Final Response`,
          lastResultText || "(no result)",
          ``,
          `## Full Intermediate Output`,
          accumulatedText || "(none)"
        ].join(`
`);
        appendFileSync2(transcriptFile, content);
        this.logger.info(`Transcript saved: ${transcriptFile}`);
      } catch {}
    }
  }
  async processStderr(groupId, stderr) {
    const reader = stderr.getReader();
    const decoder = new TextDecoder;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done)
          break;
        const text = decoder.decode(value, { stream: true });
        if (text.trim()) {
          this.logger.debug(`[${groupId} stderr] ${text.trim()}`);
        }
      }
    } catch {} finally {
      reader.releaseLock();
    }
  }
  cleanupIdleSessions() {
    const now = Date.now();
    for (const [groupId, session] of this.sessions) {
      if (!session.isRunning && now - session.lastActivity > this.sessionTimeoutMs) {
        this.logger.info(`Cleaning up idle session for ${groupId}`);
        this.sessions.delete(groupId);
      }
    }
  }
  setPermissionMode(groupId, mode) {
    const session = this.sessions.get(groupId);
    if (session) {
      this.logger.info(`Permission mode for ${groupId} changed to ${mode}`);
    }
  }
  resetSession(groupId) {
    const session = this.sessions.get(groupId);
    if (session?.isRunning)
      return false;
    if (session) {
      session.sessionId = null;
      session.messageQueue = [];
      this.logger.info(`Session reset for ${groupId}`);
    }
    this.sessions.delete(groupId);
    return true;
  }
  async autoCommit(groupId, projectPath, userMessage) {
    try {
      const gitCheck = Bun.spawnSync(["git", "rev-parse", "--git-dir"], { cwd: projectPath });
      if (gitCheck.exitCode !== 0) {
        this.logger.debug(`Skipping auto-commit for ${projectPath}: not a git repo`);
        return;
      }
      const statusResult = Bun.spawnSync(["git", "status", "--porcelain"], { cwd: projectPath });
      const changes = statusResult.stdout.toString().trim();
      if (!changes)
        return;
      Bun.spawnSync(["git", "add", "-A"], { cwd: projectPath });
      const shortMsg = userMessage.length > 60 ? userMessage.slice(0, 57) + "..." : userMessage;
      const commitMsg = `[kronus-daemon] ${shortMsg}

Auto-committed by Kronus daemon after Telegram session.
Group: ${groupId}`;
      const commitResult = Bun.spawnSync(["git", "commit", "-m", commitMsg, "--no-verify"], { cwd: projectPath });
      if (commitResult.exitCode === 0) {
        this.logger.info(`Auto-committed changes in ${projectPath}`);
        const pushResult = Bun.spawnSync(["git", "push"], { cwd: projectPath });
        if (pushResult.exitCode === 0) {
          this.logger.info(`Auto-pushed changes in ${projectPath}`);
        } else {
          this.logger.warn(`Auto-push failed for ${projectPath}: ${pushResult.stderr.toString()}`);
        }
      }
    } catch (error) {
      this.logger.error(`Auto-commit failed for ${projectPath}: ${error}`);
    }
  }
  setSessionId(groupId, sessionId) {
    let session = this.sessions.get(groupId);
    if (!session) {
      const project = getProjectForGroup(groupId);
      session = {
        sessionId: null,
        projectPath: project?.path ?? process.cwd(),
        groupId,
        lastActivity: Date.now(),
        isRunning: false,
        messageQueue: []
      };
      this.sessions.set(groupId, session);
    }
    session.sessionId = sessionId;
    this.logger.info(`Session ID set for ${groupId}: ${sessionId}`);
  }
  async stopSession(groupId) {
    const proc = this.processes.get(groupId);
    if (!proc)
      return false;
    proc.kill("SIGTERM");
    await new Promise((resolve) => setTimeout(resolve, 1000));
    try {
      proc.kill("SIGKILL");
    } catch {}
    const session = this.sessions.get(groupId);
    if (session)
      session.isRunning = false;
    this.processes.delete(groupId);
    this.logger.info(`Force stopped session for ${groupId}`);
    return true;
  }
  getSessionId(groupId) {
    return this.sessions.get(groupId)?.sessionId ?? null;
  }
  getStatus() {
    return Array.from(this.sessions.entries()).map(([groupId, session]) => ({
      groupId,
      sessionId: session.sessionId,
      isRunning: session.isRunning,
      lastActivity: session.lastActivity,
      queueSize: session.messageQueue.length
    }));
  }
  async shutdown() {
    this.stopCleanup();
    this.logger.info("Shutting down all sessions...");
    for (const [groupId, proc] of this.processes) {
      this.logger.info(`Killing process for ${groupId}`);
      proc.kill("SIGTERM");
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
    for (const [groupId, proc] of this.processes) {
      try {
        proc.kill("SIGKILL");
      } catch {}
    }
    this.processes.clear();
    this.sessions.clear();
  }
}

// src/collaborator.ts
var import_grammy = __toESM(require_mod(), 1);
var CACHE_TTL_MS = 5 * 60 * 1000;
var APPROVAL_TIMEOUT_MS = 5 * 60 * 1000;

class CollaboratorManager {
  bot;
  logger;
  memberCountCache = new Map;
  pendingApprovals = new Map;
  constructor(bot, logger) {
    this.bot = bot;
    this.logger = logger;
  }
  async isActive(groupId) {
    const access = loadAccess();
    const group = access.groups[groupId];
    if (!group)
      return false;
    const mode = group.collaboratorMode ?? "auto";
    if (mode === "on")
      return true;
    if (mode === "off")
      return false;
    const count = await this.getMemberCount(groupId);
    return count > 2;
  }
  async getMemberCount(groupId) {
    const cached = this.memberCountCache.get(groupId);
    if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS) {
      return cached.count;
    }
    try {
      const chatId = parseInt(groupId);
      if (isNaN(chatId))
        return 0;
      const count = await this.bot.api.getChatMemberCount(chatId);
      this.memberCountCache.set(groupId, { count, checkedAt: Date.now() });
      return count;
    } catch (error) {
      this.logger.debug(`Failed to get member count for ${groupId}: ${error}`);
      return cached?.count ?? 0;
    }
  }
  invalidateCache(groupId) {
    this.memberCountCache.delete(groupId);
  }
  async requestApproval(ctx, groupId, userId) {
    const approvalKey = `${groupId}:${userId}`;
    if (this.pendingApprovals.has(approvalKey)) {
      await ctx.reply("Your access request is pending admin approval.");
      return;
    }
    const username = ctx.from?.username ? `@${ctx.from.username}` : `user ${userId}`;
    const keyboard = new import_grammy.InlineKeyboard().text("Approve", `collab_approve_${userId}`).text("Deny", `collab_deny_${userId}`);
    try {
      const msg = await ctx.reply(`*Access Request*
${username} wants to use Claude in this group.

_Only admins can approve._`, { parse_mode: "Markdown", reply_markup: keyboard });
      const timeout = setTimeout(() => {
        this.pendingApprovals.delete(approvalKey);
        this.bot.api.editMessageText(parseInt(groupId), msg.message_id, `*Access Request*
${username} \u2014 expired.`, { parse_mode: "Markdown" }).catch(() => {});
      }, APPROVAL_TIMEOUT_MS);
      this.pendingApprovals.set(approvalKey, {
        userId,
        username,
        groupId,
        messageId: msg.message_id,
        timeout
      });
    } catch (error) {
      this.logger.error(`Failed to send approval request in ${groupId}: ${error}`);
    }
  }
  async handleApprovalCallback(ctx, groupId, data) {
    const senderId = String(ctx.from?.id ?? "");
    if (!isGroupAdmin(groupId, senderId)) {
      await ctx.answerCallbackQuery({ text: "Only admins can approve access." });
      return;
    }
    const parts = data.split("_");
    const action = parts[1];
    const userId = parts.slice(2).join("_");
    const approvalKey = `${groupId}:${userId}`;
    const pending = this.pendingApprovals.get(approvalKey);
    if (!pending) {
      await ctx.answerCallbackQuery({ text: "This request has expired." });
      return;
    }
    clearTimeout(pending.timeout);
    this.pendingApprovals.delete(approvalKey);
    if (action === "approve") {
      addGroupCollaborator(groupId, userId);
      await ctx.answerCallbackQuery({ text: "Approved!" });
      await ctx.editMessageText(`*Access Granted*
${pending.username} can now use /c to talk to Claude.`, { parse_mode: "Markdown" });
      this.logger.info(`Collaborator approved: ${userId} in ${groupId} (by ${senderId})`);
    } else {
      await ctx.answerCallbackQuery({ text: "Denied." });
      await ctx.editMessageText(`*Access Denied*
${pending.username} was not granted Claude access.`, { parse_mode: "Markdown" });
      this.logger.info(`Collaborator denied: ${userId} in ${groupId} (by ${senderId})`);
    }
  }
  cleanup() {
    for (const [, pending] of this.pendingApprovals) {
      clearTimeout(pending.timeout);
    }
    this.pendingApprovals.clear();
  }
}

// src/telegram-router.ts
import { writeFileSync as writeFileSync3 } from "fs";
import { join as join3, extname, basename } from "path";

class TelegramRouter {
  bot;
  sessionManager;
  collaboratorManager;
  logger;
  pendingQuestions = new Map;
  statusMessages = new Map;
  constructor(botToken, logger, sessionTimeoutMs) {
    this.bot = new import_grammy2.Bot(botToken);
    this.logger = logger;
    const callbacks = {
      onText: this.handleText.bind(this),
      onStatus: this.handleStatus.bind(this),
      onQuestion: this.handleQuestion.bind(this),
      onError: this.handleError.bind(this),
      onSessionEnd: this.handleSessionEnd.bind(this)
    };
    this.sessionManager = new SessionManager(callbacks, logger, sessionTimeoutMs);
    this.collaboratorManager = new CollaboratorManager(this.bot, logger);
    this.setupHandlers();
  }
  setupHandlers() {
    this.bot.on("callback_query:data", async (ctx) => {
      const chatId = String(ctx.chat?.id ?? "");
      const data = ctx.callbackQuery.data;
      if (data.startsWith("menu_")) {
        const cmd = data.replace("menu_", "");
        const noArgCommands = {
          new: "Session reset. Next message starts a fresh conversation.",
          stop: "Use /stop to stop the current session.",
          sessions: "Use /sessions to see all active sessions.",
          history: "Use /history to see past sessions.",
          status: "Use /status to see session info.",
          help: "Use /help for the full command list.",
          setup: "Use /setup or /setup <path> to connect a project."
        };
        const argCommands = {
          mode: "Usage: /mode <plan|accept|default|dontask|bypass|auto>",
          switch: "Usage: /switch <session_id>",
          c: "Usage: /c <message to Claude>",
          collab: "Usage: /collab <list|add|remove|on|off|auto>",
          trust: "Usage: /trust <tool_name>"
        };
        if (argCommands[cmd]) {
          await ctx.answerCallbackQuery({ text: argCommands[cmd], show_alert: true });
        } else {
          await ctx.answerCallbackQuery({ text: noArgCommands[cmd] ?? `Use /${cmd}` });
          try {
            await this.bot.api.sendMessage(parseInt(chatId), `/${cmd}`);
          } catch {}
        }
        return;
      }
      if (data.startsWith("collab_")) {
        await this.collaboratorManager.handleApprovalCallback(ctx, chatId, data);
        return;
      }
      const pending = this.pendingQuestions.get(chatId);
      if (!pending) {
        await ctx.answerCallbackQuery({ text: "No active question." });
        return;
      }
      if (data.startsWith("answer_")) {
        const idx = parseInt(data.split("_")[1]);
        const option = pending.question.options[idx];
        if (option) {
          clearTimeout(pending.timeout);
          this.pendingQuestions.delete(chatId);
          await ctx.answerCallbackQuery({ text: `Selected: ${option.label}` });
          await ctx.editMessageReplyMarkup({ reply_markup: undefined });
          pending.resolve(option.label);
        }
      }
    });
    this.bot.on("message:text", async (ctx, next) => {
      const chatId = String(ctx.chat.id);
      const chatType = ctx.chat.type;
      const senderId = String(ctx.from.id);
      const messageText = ctx.message.text;
      const pending = this.pendingQuestions.get(chatId);
      if (pending) {
        clearTimeout(pending.timeout);
        this.pendingQuestions.delete(chatId);
        pending.resolve(messageText);
        return;
      }
      if (messageText.startsWith("/")) {
        await next();
        return;
      }
      if (!this.gate(chatId, chatType, senderId, ctx)) {
        return;
      }
      if (chatType === "group" || chatType === "supergroup") {
        const isCollabMode = await this.collaboratorManager.isActive(chatId);
        if (isCollabMode) {
          return;
        }
      }
      const queuedMessage = {
        text: messageText,
        chatId: ctx.chat.id,
        messageId: ctx.message.message_id,
        fromId: ctx.from.id,
        timestamp: Date.now()
      };
      try {
        await ctx.react("\uD83D\uDC40");
      } catch {}
      await this.sessionManager.handleMessage(chatId, queuedMessage);
    });
    this.bot.on("message:photo", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const chatType = ctx.chat.type;
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, chatType, senderId, ctx))
        return;
      try {
        const photos = ctx.message.photo;
        const photo = photos[photos.length - 1];
        const file = await ctx.api.getFile(photo.file_id);
        const fileUrl = `https://api.telegram.org/file/bot${this.bot.token}/${file.file_path}`;
        const inboxDir = getInboxDir(chatId);
        const ext = extname(file.file_path ?? ".jpg") || ".jpg";
        const filename = `photo_${Date.now()}${ext}`;
        const localPath = join3(inboxDir, filename);
        const response = await fetch(fileUrl);
        const buffer = await response.arrayBuffer();
        writeFileSync3(localPath, Buffer.from(buffer));
        this.logger.info(`Downloaded photo to ${localPath}`);
        const caption = ctx.message.caption ?? "Analyze this image";
        const queuedMessage = {
          text: `I uploaded a photo to ${localPath}. ${caption}`,
          chatId: ctx.chat.id,
          messageId: ctx.message.message_id,
          fromId: ctx.from.id,
          timestamp: Date.now()
        };
        await ctx.react("\uD83D\uDC40");
        await this.sessionManager.handleMessage(chatId, queuedMessage);
      } catch (error) {
        this.logger.error(`Failed to download photo: ${error}`);
        await ctx.reply("Failed to download photo.");
      }
    });
    this.bot.on("message:document", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const chatType = ctx.chat.type;
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, chatType, senderId, ctx))
        return;
      try {
        const doc = ctx.message.document;
        const file = await ctx.api.getFile(doc.file_id);
        const fileUrl = `https://api.telegram.org/file/bot${this.bot.token}/${file.file_path}`;
        const inboxDir = getInboxDir(chatId);
        const filename = doc.file_name ?? `file_${Date.now()}`;
        const localPath = join3(inboxDir, filename);
        const response = await fetch(fileUrl);
        const buffer = await response.arrayBuffer();
        writeFileSync3(localPath, Buffer.from(buffer));
        this.logger.info(`Downloaded document to ${localPath} (${doc.file_name}, ${doc.file_size} bytes)`);
        const caption = ctx.message.caption ?? `I uploaded ${doc.file_name ?? "a file"}. Analyze it.`;
        const queuedMessage = {
          text: `I uploaded a file to ${localPath} (${doc.file_name ?? "unknown"}, ${doc.file_size ?? 0} bytes). ${caption}`,
          chatId: ctx.chat.id,
          messageId: ctx.message.message_id,
          fromId: ctx.from.id,
          timestamp: Date.now()
        };
        await ctx.react("\uD83D\uDC40");
        await this.sessionManager.handleMessage(chatId, queuedMessage);
      } catch (error) {
        this.logger.error(`Failed to download document: ${error}`);
        await ctx.reply("Failed to download file.");
      }
    });
    this.bot.on("chat_member", (ctx) => {
      const chatId = String(ctx.chat.id);
      this.collaboratorManager.invalidateCache(chatId);
      this.logger.debug(`Member change in ${chatId} \u2014 collaborator cache invalidated`);
    });
    this.bot.command("mode", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const arg = ctx.match?.trim().toLowerCase();
      const modeMap = {
        plan: "plan",
        accept: "acceptEdits",
        acceptedits: "acceptEdits",
        default: "default",
        dontask: "dontAsk",
        bypass: "bypassPermissions",
        auto: "auto"
      };
      const mode = modeMap[arg ?? ""];
      if (!mode) {
        await ctx.reply(`Usage: /mode <plan|accept|default|dontask|bypass|auto>

` + `Current modes:
` + `- plan \u2014 Claude plans but doesn't make changes
` + `- accept \u2014 Auto-accept file edits
` + `- default \u2014 Ask for permission on dangerous ops
` + `- dontask \u2014 Don't ask, just do
` + `- bypass \u2014 Skip all permission checks
` + "- auto \u2014 Let Claude decide");
        return;
      }
      const updated = updateProjectConfig(chatId, "permissionMode", mode);
      if (updated) {
        this.sessionManager.setPermissionMode(chatId, mode);
        await ctx.reply(`Permission mode set to: ${mode}
Takes effect on next message.`);
      } else {
        await ctx.reply("This group is not mapped to a project. Use kronus-init first.");
      }
    });
    this.bot.command("new", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const reset = this.sessionManager.resetSession(chatId);
      if (reset) {
        await ctx.reply("Session reset. Next message starts a fresh conversation.");
      } else {
        await ctx.reply("Cannot reset \u2014 a session is currently running. Use /stop first.");
      }
    });
    this.bot.command("stop", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const stopped = await this.sessionManager.stopSession(chatId);
      if (stopped) {
        await ctx.reply("Session stopped.");
      } else {
        await ctx.reply("No running session to stop.");
      }
    });
    this.bot.command("sessions", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const sessions = this.sessionManager.getStatus();
      const projects = loadProjects();
      const sections = [];
      if (sessions.length > 0) {
        const lines = sessions.map((s) => {
          const project2 = projects.projects[s.groupId];
          const name = project2?.name ?? "unknown";
          const status = s.isRunning ? "running" : "idle";
          const age = Math.round((Date.now() - s.lastActivity) / 1000);
          const sid = s.sessionId ? `\`${s.sessionId.slice(0, 8)}...\`` : "none";
          return `- *${name}*: ${status} (${age}s ago, session: ${sid}, queued: ${s.queueSize})`;
        });
        sections.push(`*Daemon Sessions:*
${lines.join(`
`)}`);
      }
      const terminalSessions = detectTerminalSessions();
      if (terminalSessions.length > 0) {
        const lines = terminalSessions.map((s) => `- PID ${s.pid}: \`${s.cwd}\``);
        sections.push(`*Terminal Sessions:*
${lines.join(`
`)}`);
      }
      const project = projects.projects[chatId];
      if (project) {
        const diskSessions = discoverDiskSessions(project.path).slice(0, 5);
        if (diskSessions.length > 0) {
          const lines = diskSessions.map((s) => {
            return `- \`${s.shortId}...\` \u2014 ${formatRelativeTime(s.lastModified)}`;
          });
          sections.push(`*Recent Sessions (${project.name}):*
${lines.join(`
`)}`);
        }
      }
      if (sections.length === 0) {
        await ctx.reply("No sessions found.");
        return;
      }
      await ctx.reply(sections.join(`

`) + `

Use /switch <id> to switch sessions.`, { parse_mode: "Markdown" });
    });
    this.bot.command("resume", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const sessionId = ctx.match?.trim();
      if (!sessionId) {
        const currentId = this.sessionManager.getSessionId(chatId);
        if (currentId) {
          await ctx.reply(`Current session: \`${currentId}\`

Usage: /resume <session_id>`, { parse_mode: "Markdown" });
        } else {
          await ctx.reply("No active session. Usage: /resume <session_id>");
        }
        return;
      }
      this.sessionManager.setSessionId(chatId, sessionId);
      await ctx.reply(`Attached to session: \`${sessionId}\`
Next message will resume this session.`, { parse_mode: "Markdown" });
    });
    this.bot.command("trust", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const tool = ctx.match?.trim();
      if (!tool) {
        const project = loadProjects().projects[chatId];
        const tools = project?.allowedTools?.join(", ") ?? "none";
        await ctx.reply(`Usage: /trust <tool_name>

` + `Current allowed tools: ${tools}

` + `Common tools: Read, Write, Edit, Glob, Grep, Bash, WebSearch, WebFetch`);
        return;
      }
      const added = addAllowedTool(chatId, tool);
      if (added) {
        await ctx.reply(`Added "${tool}" to allowed tools. Takes effect on next message.`);
      } else {
        await ctx.reply("This group is not mapped to a project.");
      }
    });
    this.bot.command("status", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const sessions = this.sessionManager.getStatus();
      const thisSession = sessions.find((s) => s.groupId === chatId);
      const project = loadProjects().projects[chatId];
      if (!project) {
        await ctx.reply("This group is not mapped to a project.");
        return;
      }
      const status = thisSession?.isRunning ? "running" : "idle";
      const sid = thisSession?.sessionId ? thisSession.sessionId.slice(0, 8) + "..." : "none";
      const age = thisSession ? Math.round((Date.now() - thisSession.lastActivity) / 1000) + "s ago" : "never";
      await ctx.reply(`*${project.name}*
` + `Path: \`${project.path}\`
` + `Mode: ${project.permissionMode}
` + `Tools: ${project.allowedTools.join(", ")}
` + `Status: ${status}
` + `Session: ${sid}
` + `Last activity: ${age}`, { parse_mode: "Markdown" });
    });
    this.bot.command("menu", async (ctx) => {
      const keyboard = new import_grammy2.InlineKeyboard().text("\uD83D\uDCC2 /setup \u2014 Connect project", "menu_setup").text("\u2139\uFE0F /status \u2014 Session info", "menu_status").row().text("\uD83C\uDD95 /new \u2014 Fresh session", "menu_new").text("\uD83D\uDED1 /stop \u2014 Stop session", "menu_stop").row().text("\uD83D\uDD04 /sessions \u2014 List sessions", "menu_sessions").text("\uD83D\uDCDC /history \u2014 Past sessions", "menu_history").row().text("\u2699\uFE0F /mode \u2014 Permission mode", "menu_mode").text("\uD83D\uDD00 /switch \u2014 Switch session", "menu_switch").row().text("\uD83D\uDCAC /c \u2014 Message Claude", "menu_c").text("\uD83D\uDC65 /collab \u2014 Manage access", "menu_collab").row().text("\uD83D\uDD10 /trust \u2014 Allow tool", "menu_trust").text("\u2753 /help \u2014 Full help", "menu_help").row();
      await ctx.reply(`<b>Kronus Menu</b>
Tap a command to run it or see usage:`, { parse_mode: "HTML", reply_markup: keyboard });
    });
    this.bot.command("help", async (ctx) => {
      await ctx.reply(`*Kronus Daemon v4.2*

` + `Send a message to start a Claude session for this project.

` + `*Setup:*
` + `/setup \u2014 Connect this group to a project

` + `*Session Control:*
` + `/mode <plan|accept|default> \u2014 Switch permission mode
` + `/new \u2014 Start fresh session
` + `/stop \u2014 Stop running session
` + `/resume <id> \u2014 Attach to existing session
` + `/switch <id> \u2014 Switch to a different session
` + `/sessions \u2014 List all sessions
` + `/history \u2014 Past sessions for this group

` + `*Collaborator Mode:*
` + `/c <message> \u2014 Send message to Claude (in collab mode)
` + `/collab list \u2014 Who has Claude access
` + `/collab add <id> \u2014 Grant Claude access
` + `/collab remove <id> \u2014 Revoke Claude access
` + `/collab on|off|auto \u2014 Control collaborator mode

` + `*Permissions:*
` + `/trust <tool> \u2014 Add tool to allowed list

` + `*Info:*
` + `/status \u2014 This group's session info
` + `/help \u2014 This message

` + `*Files:*
` + "Send photos or documents \u2014 they get downloaded and passed to Claude.", { parse_mode: "Markdown" });
    });
    this.bot.command("setup", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const chatType = ctx.chat.type;
      const senderId = String(ctx.from.id);
      if (chatType === "private") {
        await ctx.reply("Use /setup in a group chat, not in DMs.");
        return;
      }
      const access = loadAccess();
      if (!access.allowFrom.includes(senderId)) {
        await ctx.reply("Only authorized users can set up projects.");
        return;
      }
      const existingProject = loadProjects().projects[chatId];
      if (existingProject) {
        await ctx.reply(`This group is already mapped to *${existingProject.name}*
` + `Path: \`${existingProject.path}\`

` + "Use /new to reset the session, or create a new group for a different project.", { parse_mode: "Markdown" });
        return;
      }
      const arg = ctx.match?.trim();
      if (!arg) {
        const terminalSessions2 = detectTerminalSessions();
        const lines = [`*Available projects:*
`];
        if (terminalSessions2.length > 0) {
          lines.push("*Running Claude sessions:*");
          terminalSessions2.forEach((session, idx2) => {
            lines.push(`\`${idx2 + 1}\` \u2014 ${session.cwd} (PID ${session.pid})`);
          });
        } else {
          lines.push("_No running Claude sessions detected._");
        }
        lines.push(`
*Usage:*`, "`/setup 1` \u2014 Pick by index", "`/setup /path/to/project` \u2014 Pick by path");
        await ctx.reply(lines.join(`
`), { parse_mode: "Markdown" });
        return;
      }
      let projectPath;
      const terminalSessions = detectTerminalSessions();
      const idx = parseInt(arg);
      if (!isNaN(idx) && idx >= 1 && idx <= terminalSessions.length) {
        projectPath = terminalSessions[idx - 1].cwd;
      } else if (arg.startsWith("/")) {
        projectPath = arg;
      } else {
        await ctx.reply("Invalid argument. Use an index (e.g., `/setup 1`) or an absolute path.", { parse_mode: "Markdown" });
        return;
      }
      const projectName = basename(projectPath);
      registerProject(chatId, projectName, projectPath, senderId);
      const diskSessions = discoverDiskSessions(projectPath);
      let sessionNote = "";
      if (diskSessions.length > 0) {
        const latestSession = diskSessions[0];
        this.sessionManager.setSessionId(chatId, latestSession.sessionId);
        sessionNote = `
Resuming session: \`${latestSession.shortId}...\` (${formatRelativeTime(latestSession.lastModified)})`;
      }
      this.logger.info(`Project setup: ${chatId} \u2192 ${projectPath} (by user ${senderId})`);
      await ctx.reply(`Project connected!

` + `*${projectName}*
` + `Path: \`${projectPath}\`
` + `Mode: default
` + `Admin: you${sessionNote}

` + "Send a message to start working.", { parse_mode: "Markdown" });
      try {
        const introText = `<b>\uD83D\uDCCC Kronus \u2014 Quick Start</b>

` + `This group is connected to <b>${projectName}</b>.

` + `<b>How to talk to Claude:</b>
` + `\u2022 In collaborator mode: use <code>/c your message</code>
` + `\u2022 Solo mode: just type your message directly

` + `<b>Session:</b>
` + `/new \u2014 Fresh session
` + `/stop \u2014 Stop current session
` + `/sessions \u2014 List sessions
` + `/status \u2014 Session info

` + `<b>Collaboration:</b>
` + `/c &lt;message&gt; \u2014 Talk to Claude
` + `/collab list \u2014 Who has access

` + `<b>More:</b>
` + `/menu \u2014 Interactive command buttons
` + `/help \u2014 Full command list

` + `<i>Send photos or files to include them in your request.</i>`;
        const introMsg = await this.bot.api.sendMessage(parseInt(chatId), introText, { parse_mode: "HTML" });
        await this.bot.api.pinChatMessage(parseInt(chatId), introMsg.message_id, { disable_notification: true });
      } catch (pinError) {
        this.logger.debug(`Could not pin intro in ${chatId}: ${pinError}`);
      }
    });
    this.bot.command("switch", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const shortId = ctx.match?.trim();
      if (!shortId) {
        await ctx.reply(`Usage: /switch <session_id>

Use /sessions or /history to find session IDs.`);
        return;
      }
      const project = loadProjects().projects[chatId];
      if (!project) {
        await ctx.reply("This group is not mapped to a project.");
        return;
      }
      const fullId = resolveShortId(shortId, project.path);
      if (!fullId) {
        const diskSessions = discoverDiskSessions(project.path);
        const matches = diskSessions.filter((s) => s.sessionId.startsWith(shortId));
        if (matches.length > 1) {
          const matchList = matches.map((s) => `\`${s.shortId}...\``).join(", ");
          await ctx.reply(`Ambiguous ID. Matches: ${matchList}

Provide more characters.`, { parse_mode: "Markdown" });
        } else {
          await ctx.reply(`No session found matching \`${shortId}\`.`, { parse_mode: "Markdown" });
        }
        return;
      }
      this.sessionManager.setSessionId(chatId, fullId);
      await ctx.reply(`Switched to session: \`${fullId.slice(0, 8)}...\`
Next message will resume this session.`, { parse_mode: "Markdown" });
    });
    this.bot.command("history", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx))
        return;
      const project = loadProjects().projects[chatId];
      if (!project) {
        await ctx.reply("This group is not mapped to a project.");
        return;
      }
      const history = loadSessionHistory(chatId);
      if (history.length > 0) {
        const lines = history.slice(-10).reverse().map((entry) => {
          const started = new Date(entry.startedAt).toLocaleString();
          const sid = entry.sessionId.slice(0, 8);
          const ended = entry.endedAt ? "ended" : "active";
          return `\`${sid}...\` \u2014 ${started} (${ended}, ${entry.source})`;
        });
        await ctx.reply(`*Session History \u2014 ${project.name}*

${lines.join(`
`)}

` + "Use /switch <id> to resume a past session.", { parse_mode: "Markdown" });
      } else {
        const diskSessions = discoverDiskSessions(project.path).slice(0, 10);
        if (diskSessions.length === 0) {
          await ctx.reply("No session history found.");
          return;
        }
        const lines = diskSessions.map((s) => {
          return `\`${s.shortId}...\` \u2014 ${formatRelativeTime(s.lastModified)} (disk)`;
        });
        await ctx.reply(`*Sessions on disk \u2014 ${project.name}*

${lines.join(`
`)}

` + "Use /switch <id> to resume a session.", { parse_mode: "Markdown" });
      }
    });
    this.bot.command("c", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      const chatType = ctx.chat.type;
      if (chatType === "private") {
        await ctx.reply("Use /c in group chats with collaborator mode.");
        return;
      }
      const project = loadProjects().projects[chatId];
      if (!project) {
        await ctx.reply("This group is not mapped to a project. Use /setup first.");
        return;
      }
      if (!hasClaudeAccess(chatId, senderId)) {
        await this.collaboratorManager.requestApproval(ctx, chatId, senderId);
        return;
      }
      let messageText = ctx.match?.trim() ?? "";
      if (ctx.message.reply_to_message) {
        const repliedText = ctx.message.reply_to_message.text ?? ctx.message.reply_to_message.caption ?? "";
        if (repliedText) {
          const prefix = messageText ? `${messageText}

Context (replied message):
` : `Regarding this message:
`;
          messageText = `${prefix}${repliedText}`;
        }
      }
      if (!messageText) {
        await ctx.reply(`Usage: /c <message to Claude>

Or reply to a message with /c to include it as context.`);
        return;
      }
      try {
        await ctx.replyWithChatAction("typing");
      } catch {}
      const queuedMessage = {
        text: messageText,
        chatId: ctx.chat.id,
        messageId: ctx.message.message_id,
        fromId: ctx.from.id,
        timestamp: Date.now()
      };
      await this.sessionManager.handleMessage(chatId, queuedMessage);
    });
    this.bot.command("collab", async (ctx) => {
      const chatId = String(ctx.chat.id);
      const senderId = String(ctx.from.id);
      if (ctx.chat.type === "private") {
        await ctx.reply("Use /collab in group chats.");
        return;
      }
      const project = loadProjects().projects[chatId];
      if (!project) {
        await ctx.reply("This group is not mapped to a project. Use /setup first.");
        return;
      }
      const args = ctx.match?.trim().split(/\s+/) ?? [];
      const subcommand = args[0]?.toLowerCase() ?? "";
      switch (subcommand) {
        case "list": {
          const access = loadAccess();
          const group = access.groups[chatId];
          const allowFrom = group?.allowFrom ?? [];
          const collaborators = group?.collaborators ?? [];
          const admins = group?.adminUsers ?? [];
          const mode = group?.collaboratorMode ?? "auto";
          const lines = [`*Collaborator Mode: ${mode}*
`];
          if (admins.length > 0)
            lines.push(`*Admins:* ${admins.join(", ")}`);
          if (allowFrom.length > 0)
            lines.push(`*Owners:* ${allowFrom.join(", ")}`);
          if (collaborators.length > 0)
            lines.push(`*Collaborators:* ${collaborators.join(", ")}`);
          if (collaborators.length === 0 && allowFrom.length <= 1) {
            lines.push(`
_No collaborators yet. Use /collab add <user\\_id> to add._`);
          }
          await ctx.reply(lines.join(`
`), { parse_mode: "Markdown" });
          break;
        }
        case "add": {
          if (!isGroupAdmin(chatId, senderId)) {
            await ctx.reply("Only admins can add collaborators.");
            return;
          }
          const userId = args[1];
          if (!userId) {
            await ctx.reply("Usage: /collab add <user_id>");
            return;
          }
          addGroupCollaborator(chatId, userId);
          await ctx.reply(`Added user ${userId} as collaborator.`);
          break;
        }
        case "remove": {
          if (!isGroupAdmin(chatId, senderId)) {
            await ctx.reply("Only admins can remove collaborators.");
            return;
          }
          const userId = args[1];
          if (!userId) {
            await ctx.reply("Usage: /collab remove <user_id>");
            return;
          }
          const removed = removeGroupCollaborator(chatId, userId);
          if (removed) {
            await ctx.reply(`Removed user ${userId} from collaborators.`);
          } else {
            await ctx.reply(`User ${userId} is not a collaborator.`);
          }
          break;
        }
        case "on":
        case "off":
        case "auto": {
          if (!isGroupAdmin(chatId, senderId)) {
            await ctx.reply("Only admins can change collaborator mode.");
            return;
          }
          setCollaboratorMode(chatId, subcommand);
          const desc = subcommand === "auto" ? "auto (activates when >2 members)" : subcommand;
          await ctx.reply(`Collaborator mode set to: *${desc}*`, { parse_mode: "Markdown" });
          break;
        }
        default:
          await ctx.reply(`*Collaborator commands:*
` + `/collab list \u2014 Who has Claude access
` + `/collab add <id> \u2014 Grant access
` + `/collab remove <id> \u2014 Revoke access
` + "/collab on|off|auto \u2014 Set mode", { parse_mode: "Markdown" });
      }
    });
  }
  gate(chatId, chatType, senderId, ctx) {
    const access = loadAccess();
    if (access.dmPolicy === "disabled")
      return false;
    if (chatType === "private") {
      if (access.allowFrom.includes(senderId))
        return true;
      this.logger.info(`Blocked DM from unknown sender: ${senderId}`);
      return false;
    }
    if (chatType === "group" || chatType === "supergroup") {
      const groupPolicy = access.groups[chatId];
      if (!groupPolicy) {
        this.logger.debug(`Message from unmapped group: ${chatId}`);
        return false;
      }
      const groupAllowFrom = groupPolicy.allowFrom ?? [];
      if (groupAllowFrom.length > 0 && !groupAllowFrom.includes(senderId)) {
        return false;
      }
      if (groupPolicy.requireMention) {
        const mentioned = this.isMentioned(ctx, access.mentionPatterns);
        if (!mentioned)
          return false;
      }
      return true;
    }
    return false;
  }
  isMentioned(ctx, extraPatterns) {
    const entities = ctx.message?.entities ?? ctx.message?.caption_entities ?? [];
    const text = ctx.message?.text ?? ctx.message?.caption ?? "";
    const botInfo = this.bot.botInfo;
    for (const entity of entities) {
      if (entity.type === "mention") {
        const mentioned = text.slice(entity.offset, entity.offset + entity.length);
        if (botInfo && mentioned.toLowerCase() === `@${botInfo.username}`.toLowerCase()) {
          return true;
        }
      }
    }
    if (botInfo && ctx.message?.reply_to_message?.from?.id === botInfo.id) {
      return true;
    }
    for (const pattern of extraPatterns ?? []) {
      try {
        if (new RegExp(pattern, "i").test(text))
          return true;
      } catch {}
    }
    return false;
  }
  async handleText(groupId, text) {
    const chatId = parseInt(groupId);
    if (isNaN(chatId))
      return;
    await this.deleteStatusMessage(groupId);
    const html = markdownToTelegramHtml(text);
    const chunks = chunkText(html);
    for (const chunk of chunks) {
      try {
        await this.bot.api.sendMessage(chatId, chunk, { parse_mode: "HTML" });
      } catch {
        try {
          const plain = stripHtml(chunk);
          await this.bot.api.sendMessage(chatId, plain);
        } catch (error) {
          this.logger.error(`Failed to send message to ${groupId}: ${error}`);
        }
      }
    }
  }
  async handleStatus(groupId, status) {
    const chatId = parseInt(groupId);
    if (isNaN(chatId))
      return;
    const existingMsgId = this.statusMessages.get(groupId);
    try {
      if (existingMsgId) {
        await this.bot.api.editMessageText(chatId, existingMsgId, `\u23F3 ${status}`, { parse_mode: "HTML" });
      } else {
        const msg = await this.bot.api.sendMessage(chatId, `\u23F3 ${status}`, { parse_mode: "HTML" });
        this.statusMessages.set(groupId, msg.message_id);
      }
    } catch {
      try {
        const plain = `\u23F3 ${stripHtml(status)}`;
        if (existingMsgId) {
          await this.bot.api.editMessageText(chatId, existingMsgId, plain);
        } else {
          const msg = await this.bot.api.sendMessage(chatId, plain);
          this.statusMessages.set(groupId, msg.message_id);
        }
      } catch {}
    }
  }
  async handleQuestion(groupId, question) {
    const chatId = parseInt(groupId);
    if (isNaN(chatId))
      return "";
    await this.deleteStatusMessage(groupId);
    return new Promise(async (resolve) => {
      const keyboard = new import_grammy2.InlineKeyboard;
      question.options.forEach((opt, idx) => {
        const letter = String.fromCharCode(65 + idx);
        keyboard.text(`${letter}: ${opt.label}`, `answer_${idx}`);
        if ((idx + 1) % 2 === 0)
          keyboard.row();
      });
      let questionText = `<b>Claude is asking:</b>
${markdownToTelegramHtml(question.question)}`;
      if (question.options.length > 0) {
        questionText += `
`;
        question.options.forEach((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          questionText += `
<b>${letter}.</b> ${markdownToTelegramHtml(opt.label)}`;
          if (opt.description)
            questionText += ` \u2014 ${markdownToTelegramHtml(opt.description)}`;
        });
        questionText += `

<i>Tap a button or type a custom answer.</i>`;
      } else {
        questionText += `

<i>Type your answer:</i>`;
      }
      try {
        const msg = await this.bot.api.sendMessage(chatId, questionText, {
          parse_mode: "HTML",
          reply_markup: question.options.length > 0 ? keyboard : undefined
        });
        const timeout = setTimeout(() => {
          this.pendingQuestions.delete(groupId);
          this.bot.api.editMessageText(chatId, msg.message_id, questionText + `

\u23F0 <i>Timed out \u2014 Claude will decide automatically.</i>`, {
            parse_mode: "HTML"
          }).catch(() => {});
          resolve("");
        }, 120000);
        this.pendingQuestions.set(groupId, {
          groupId,
          question,
          resolve,
          timeout,
          messageId: msg.message_id
        });
      } catch (error) {
        this.logger.error(`Failed to send question to ${groupId}: ${error}`);
        resolve("");
      }
    });
  }
  async handleError(groupId, error) {
    const chatId = parseInt(groupId);
    if (isNaN(chatId))
      return;
    await this.deleteStatusMessage(groupId);
    try {
      await this.bot.api.sendMessage(chatId, `\u274C ${error}`);
    } catch {
      this.logger.error(`Failed to send error to ${groupId}: ${error}`);
    }
  }
  handleSessionEnd(groupId, sessionId) {
    this.deleteStatusMessage(groupId);
    this.logger.info(`Session ended for ${groupId} (session: ${sessionId ?? "none"})`);
  }
  async deleteStatusMessage(groupId) {
    const msgId = this.statusMessages.get(groupId);
    if (!msgId)
      return;
    const chatId = parseInt(groupId);
    try {
      await this.bot.api.deleteMessage(chatId, msgId);
    } catch {}
    this.statusMessages.delete(groupId);
  }
  async start() {
    this.logger.info("Starting Telegram router...");
    const botInfo = await this.bot.api.getMe();
    this.logger.info(`Bot connected: @${botInfo.username} (${botInfo.id})`);
    this.sessionManager.restoreSessions();
    this.sessionManager.startCleanup();
    this.bot.start({
      onStart: () => {
        this.logger.info("Bot polling started");
      }
    });
  }
  async stop() {
    this.logger.info("Stopping Telegram router...");
    for (const [, pending] of this.pendingQuestions) {
      clearTimeout(pending.timeout);
      pending.resolve("");
    }
    this.pendingQuestions.clear();
    await this.sessionManager.shutdown();
    this.collaboratorManager.cleanup();
    this.bot.stop();
    this.logger.info("Telegram router stopped");
  }
}

// src/index.ts
var PID_FILE = join4(homedir3(), ".claude", "channels", "telegram", "daemon.pid");
function writePidFile() {
  writeFileSync4(PID_FILE, String(process.pid));
}
function removePidFile() {
  try {
    unlinkSync(PID_FILE);
  } catch {}
}
function checkExistingDaemon() {
  if (!existsSync3(PID_FILE))
    return;
  try {
    const pid = parseInt(readFileSync3(PID_FILE, "utf8").trim());
    process.kill(pid, 0);
    console.error(`Daemon already running (PID ${pid}). Stop it first or remove ${PID_FILE}`);
    process.exit(1);
  } catch {
    removePidFile();
  }
}
function checkPluginConflict() {
  const settingsFile = join4(homedir3(), ".claude", "settings.json");
  try {
    const settings = JSON.parse(readFileSync3(settingsFile, "utf8"));
    const plugins = settings.enabledPlugins ?? {};
    if (plugins["telegram@claude-plugins-official"]) {
      console.error(`WARNING: The Telegram plugin is enabled in ~/.claude/settings.json.
` + `The daemon and plugin both poll getUpdates on the same bot token \u2014 they cannot run simultaneously.
` + `Disable the plugin by setting telegram@claude-plugins-official to false in ~/.claude/settings.json,
` + `or use a different bot token for the daemon.
`);
    }
  } catch {}
}
async function main() {
  console.log("Kronus Daemon v4.2 \u2014 Telegram Control Plane");
  console.log(`=============================================
`);
  checkExistingDaemon();
  checkPluginConflict();
  const config = loadDaemonConfig();
  const logger = new Logger(config.logFile);
  logger.info("Starting Kronus Daemon v4.2");
  logger.info(`State dir: ${config.stateDir}`);
  logger.info(`Log file: ${config.logFile}`);
  logger.info(`Session timeout: ${config.sessionTimeoutMs / 1000}s`);
  const router = new TelegramRouter(config.botToken, logger, config.sessionTimeoutMs);
  writePidFile();
  logger.info(`PID file: ${PID_FILE} (${process.pid})`);
  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down...`);
    await router.stop();
    removePidFile();
    logger.info("Daemon stopped");
    process.exit(0);
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGHUP", () => shutdown("SIGHUP"));
  process.on("unhandledRejection", (err) => {
    const msg = String(err);
    if (msg.includes("EPIPE"))
      return;
    logger.error(`Unhandled rejection: ${msg}`);
  });
  process.on("uncaughtException", (err) => {
    if ("code" in err && err.code === "EPIPE")
      return;
    logger.error(`Uncaught exception: ${err}`);
  });
  try {
    await router.start();
    console.log(`Daemon started successfully. Press Ctrl+C to stop.
`);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error(`Failed to start: ${msg}`);
    console.error(`Failed to start daemon: ${msg}`);
    removePidFile();
    process.exit(1);
  }
}
main();
