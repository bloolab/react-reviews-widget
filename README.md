# react-reviews-widget

Google reviews in your React or Next.js app, in one line. Also Yelp, Facebook,
Trustpilot, Tripadvisor, G2, Capterra and many more.

```tsx
import { BlooTrueWidget } from "react-reviews-widget";

<BlooTrueWidget id="YOUR_WIDGET_ID" />
```

- Real reviews, in a slider, grid, list, masonry wall or badge you design in [BlooTrue](https://www.blootrue.com/widgets/nextjs)
- No Google API key, no server code, no dependencies
- Works with the Next.js App Router and Pages Router, Vite, Remix, Gatsby and any React 17+ app
- Safe on the server: no hydration warnings, and it keeps working after client-side navigation
- Typed

## Install

```
npm install react-reviews-widget
```

## Get a widget ID

1. Make a widget at [app.blootrue.com](https://app.blootrue.com/signup?utm_source=npm&utm_medium=package&utm_campaign=readme): find your business, pick a style, publish.
2. Open the widget and click **Embed**. The ID is the last part of `blootrue-widget-…`. You can also pass the whole embed code as `id`.

The free plan is enough: one widget with your latest 10 reviews and unlimited views, with a small BlooTrue badge. Starter, $7 a month billed yearly, adds your new reviews every day and takes the badge off.

## Next.js

App Router. The component is a client component already, so you can use it straight in a server component:

```tsx
// app/page.tsx
import { BlooTrueWidget } from "react-reviews-widget";

export default function Page() {
  return (
    <main>
      <h2>What our customers say</h2>
      <BlooTrueWidget id="YOUR_WIDGET_ID" />
    </main>
  );
}
```

If your site sends a Content-Security-Policy, allow `https://api.blootrue.com` for scripts, styles, fonts, frames and requests (`script-src`, `style-src`, `font-src`, `frame-src`, `connect-src`), and `https:` for images: reviewers' photos come from more than one address.

## Vite and other React apps

```tsx
import { BlooTrueWidget } from "react-reviews-widget";

export default function App() {
  return <BlooTrueWidget id="YOUR_WIDGET_ID" className="reviews" />;
}
```

## Props

| Prop | Type | |
| --- | --- | --- |
| `id` | `string` | The widget's ID, or its whole embed code. Required. |
| `type` | `"reviews"` \| `"showcase"` \| `"photo-quote"` \| `"video-reviews"` | Only for a bare ID of another BlooTrue widget: before and after photos (Work Showcase), the photo quote form, or video reviews. Default `"reviews"`. |
| `className`, `style` | | For the box around the widget. The widget's own look is set in BlooTrue. |

Put as many reviews widgets on a page as you like: the script loads once. Put each Work Showcase, photo quote form or video reviews widget on a page once.

## How it works

It renders BlooTrue's public embed, the same `<div>` you would paste by hand, and loads BlooTrue's script from `api.blootrue.com` once. Change the design in BlooTrue and every page changes, with no new deploy. The reviews themselves are never in your bundle, and this package never invents, edits or filters them.

On a live site it also asks for one empty script per widget (`placed.js?app=react`). That is how we know a widget was placed with this package: the request carries the widget's ID and your site's address, and nothing about your visitors. It is not sent from localhost.

An `id` that is not a BlooTrue ID shows nothing and says so in the browser console.

## Links

- [Review widget for Next.js](https://www.blootrue.com/widgets/nextjs) and [for AI coding agents](https://www.blootrue.com/docs/agents)
- [Pricing](https://www.blootrue.com/pricing), [terms](https://www.blootrue.com/legal/terms), [privacy](https://www.blootrue.com/legal/privacy)

MIT licence. BlooTrue is an independent service and is not affiliated with Google, Yelp, Meta or Trustpilot.
