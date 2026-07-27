import { htmlToText } from "../src/server/import/html"
import { check, suite } from "./harness"

suite("html email extraction", () => {
  // Recruiting mail is overwhelmingly HTML-only. Before this the parser saw
  // only the subject line and the provider's snippet.
  check("tags stripped", htmlToText("<p>Hello <b>Stripe</b></p>"), "Hello Stripe")
  check("script dropped", htmlToText("<script>evil()</script><p>Safe</p>"), "Safe")
  check("style dropped", htmlToText("<style>.a{color:red}</style><p>Text</p>"), "Text")
  check("comments dropped", htmlToText("<!-- hidden -->visible"), "visible")
  check("br becomes newline", htmlToText("a<br>b"), "a\nb")
  check("entities decoded", htmlToText("<p>R&amp;D &lt;tag&gt; &quot;x&quot;&nbsp;y</p>"), 'R&D <tag> "x" y')
  check("numeric entities decoded", htmlToText("<p>caf&#233;</p>"), "café")
  check(
    "realistic message",
    htmlToText(
      "<html><head><style>p{}</style></head><body>" +
        "<div>Thanks for applying to <b>Backend Engineer</b> at Stripe.</div>" +
        "<div>Deadline: July 20, 2026</div></body></html>",
    ),
    "Thanks for applying to Backend Engineer at Stripe.\nDeadline: July 20, 2026",
  )
})
