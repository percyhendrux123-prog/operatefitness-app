# Design: operatefitness.app

The look is the deployaxiom.com one: dark, quiet, exact. Values live in `assets/brand.css`; change them there, not in a page. (`/muscles/` is built elsewhere and carries its own copy.)

## Type

- **Geist:** titles and sentences.
- **Geist Mono:** labels, numbers and buttons.
- **Cormorant Garamond italic:** one set-apart quote, nowhere else.
- All are files in `assets/fonts`. No font service.

## Color

- Ground `#121316`, panels `#17181b`, thin rules `#2c2d31`.
- Titles `#f1ede4`, sentences `#dedad1`, quiet text `#96928a`.
- Chrome is only for the one main button in a view. Every other button is an outline.
- The old gold is retired. A test fails if it comes back.

## Shapes

- Square corners, thin rules, no drop shadows.
- The mark is the three-circle triangle with the PKFIT lettering, from `assets/pkfit-lockup.svg`. Don't redraw it; a test checks it.

## Behavior

- Phone first: whole at 360 px, no sideways scroll. The top links hide below 860 px, so nothing important may live only there.
- Every button and field is at least 44 px tall. Text contrast is at least 4.5 to 1.
- Focus is visible, main pages have a skip link, and with reduced motion on nothing moves.
- One idea per section. Labels are short; the sentence under them does the explaining.
- A new page reuses `brand.css` and gets a title, a description, a share image and a line in `sitemap.xml`.
