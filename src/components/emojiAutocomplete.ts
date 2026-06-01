import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view"
import { $prose } from "@milkdown/kit/utils"

const emojiKey = new PluginKey("EMOJI_AUTOCOMPLETE")

// Common emoji shortcodes
const EMOJI_MAP: Record<string, string> = {
  smile: "😄", grin: "😁", joy: "😂", rofl: "🤣",
  wink: "😉", blush: "😊", heart_eyes: "😍",
  kissing_heart: "😘", stuck_out_tongue: "😛",
  thinking: "🤔", neutral_face: "😐", expressionless: "😑",
  unamused: "😒", roll_eyes: "🙄", smirk: "😏",
  cry: "😢", sob: "😭", scream: "😱",
  angry: "😠", rage: "😡", triumph: "😤",
  sleepy: "😪", dizzy_face: "😵", exploding_head: "🤯",
  mask: "😷", sunglasses: "😎",
  heart: "❤", broken_heart: "💔", sparkling_heart: "💖",
  star: "⭐", sparkles: "✨", fire: "🔥",
  check: "✅", x: "❌", warning: "⚠",
  question: "❓", bulb: "💡", rocket: "🚀",
  "+1": "👍", "-1": "👎", clap: "👏",
  wave: "👋", ok_hand: "👌", raised_hands: "🙌",
  pray: "🙏", muscle: "💪",
  coffee: "☕", beer: "🍺", pizza: "🍕",
  tada: "🎉", birthday: "🎂", gift: "🎁",
  book: "📖", memo: "📝", pencil: "✏",
  computer: "💻", phone: "📱", email: "📧",
  lock: "🔒", key: "🔑", link_symbol: "🔗",
  file_folder: "📁", open_file_folder: "📂",
  calendar: "📅", clock: "🕕", hourglass: "⏳",
  sun: "☀", moon: "🌙", cloud: "☁",
  rainbow: "🌈", umbrella: "☔", snowflake: "❄",
  earth: "🌍", map: "🗺", compass: "🧭",
  car: "🚗", airplane: "✈", ship: "🚢",
  bike: "🚲", bus: "🚌", train: "🚆",
  art: "🎨", music: "🎵", movie: "🎬",
  camera: "📷", tv: "📺", microphone: "🎤",
  medal: "🏅", trophy: "🏆", soccer: "⚽",
  baseball: "⚾", basketball: "🏀",
}

export function resolveEmoji(shortcode: string): string | null {
  // Remove leading colon if present
  const cleaned = shortcode.replace(/^:+|:+$/g, "")
  return EMOJI_MAP[cleaned] || null
}

export const emojiAutocompletePlugin = $prose(() => {
  return new Plugin({
    key: emojiKey,
    props: {
      handleTextInput(view, from, to, text) {
        if (text === ":") {
          // Just entered a colon, we"ll handle autocomplete on subsequent input
          return false
        }
        // Check if we have a :shortcode: pattern
        const { state } = view
        const $pos = state.doc.resolve(from)
        const nodeBefore = $pos.nodeBefore
        const textBefore = nodeBefore?.textContent || ""
        const match = textBefore.match(/:([a-z0-9_+-]+)$/i)
        if (match && text === ":") {
          // User typed : after a shortcode, resolve it
          const emoji = resolveEmoji(match[1])
          if (emoji) {
            const start = from - match[0].length - 1
            const tr = state.tr.replaceWith(start, to, state.schema.text(emoji))
            view.dispatch(tr)
            return true
          }
        }
        return false
      },
    },
  })
})
