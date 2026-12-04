import Image, { type StaticImageData } from "next/image";
import beanie from "@/assets/sample-products/beanie.jpg";
import candles from "@/assets/sample-products/candles.jpg";
import dripper from "@/assets/sample-products/dripper.jpg";
import mugs from "@/assets/sample-products/mugs.jpg";
import tote from "@/assets/sample-products/tote.jpg";
import towels from "@/assets/sample-products/towels.jpg";

// Six of the 13 products from a full extraction of
// public/sample-wholesale-line-sheet.pdf, with default rules (2x markup, MSRP
// as price when the supplier lists one). The photos are the ones printed in
// that PDF (AI-generated fictional products, see scripts/generate-sample-pdf.mjs).
interface SampleProduct {
  title: string;
  photo: StaticImageData;
  alt: string;
  variants: string;
  cost: string;
  price: string;
  priceFrom: "markup" | "msrp";
}

const PRODUCTS: SampleProduct[] = [
  {
    title: "Kyoto Ceramic Pour-Over Dripper",
    photo: dripper,
    alt: "Kyoto Ceramic Pour-Over Dripper in Matte White and Raw Terracotta",
    variants: "4 variants: 2 finishes, 2 sizes",
    cost: "16.50–19.50",
    price: "33.00–39.00",
    priceFrom: "markup",
  },
  {
    title: "Alpine Merino Beanie",
    photo: beanie,
    alt: "Alpine Merino Beanie in Forest Green and Navy",
    variants: "2 variants: Forest Green, Navy",
    cost: "14.25",
    price: "34.00",
    priceFrom: "msrp",
  },
  {
    title: "Waxed Canvas Tote",
    photo: tote,
    alt: "Waxed Canvas Tote in Olive and Black",
    variants: "4 variants: 2 colors, 2 sizes",
    cost: "24.00–29.00",
    price: "58.00–68.00",
    priceFrom: "msrp",
  },
  {
    title: "Stoneware Mug 12 oz",
    photo: mugs,
    alt: "Stoneware Mug 12 oz in Sage, Sand and Ink Blue",
    variants: "3 variants: Sage, Sand, Ink Blue",
    cost: "7.50",
    price: "18.00",
    priceFrom: "msrp",
  },
  {
    title: "Cotton Waffle Tea Towel",
    photo: towels,
    alt: "Cotton Waffle Tea Towels in Oat, Clay and Slate",
    variants: "3 variants: Oat, Clay, Slate",
    cost: "5.80",
    price: "14.00",
    priceFrom: "msrp",
  },
  {
    title: "Beeswax Taper Candles",
    photo: candles,
    alt: "Beeswax Taper Candles in Ivory and Honey",
    variants: "2 variants: Ivory, Honey",
    cost: "6.25",
    price: "15.00",
    priceFrom: "msrp",
  },
];

export default function SampleProducts() {
  return (
    <div className="mt-14">
      <div data-reveal className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
        <h3 className="text-[19px] font-semibold tracking-[-0.012em] text-[#16181A]">
          Six of the 13 products it found
        </h3>
        <p className="text-sm text-[#5F6468]">
          Cost is the supplier price. Price follows your pricing rules.
        </p>
      </div>

      <ul data-reveal="stagger" className="mt-[22px] grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {PRODUCTS.map((product) => (
          <li key={product.title} className="flex min-w-0 flex-col">
            <Image
              src={product.photo}
              alt={product.alt}
              placeholder="blur"
              sizes="(min-width: 1024px) 190px, (min-width: 640px) 30vw, 45vw"
              className="aspect-square h-auto w-full rounded-xl bg-[#F2ECE3] object-cover"
            />
            <h4 className="mt-3.5 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#16181A]">
              {product.title}
            </h4>
            <p className="mt-1 text-[13.5px] leading-[1.45] text-[#5F6468]">
              {product.variants}
            </p>
            <div className="mt-auto pt-3">
              <dl className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-1 border-t border-[#ECECE7] pt-2.5 text-[13.5px] tabular-nums">
                <dt className="text-[#5F6468]">Cost</dt>
                <dd className="text-right text-[#16181A]">{product.cost}</dd>
                <dt className="text-[#5F6468]">Price</dt>
                <dd className="text-right font-semibold text-[#16181A]">{product.price}</dd>
              </dl>
              {product.priceFrom === "markup" ? (
                <span className="mt-2.5 inline-block rounded-full bg-[#E9F0EC] px-2 py-0.5 text-xs font-semibold text-[#17483A]">
                  2x cost
                </span>
              ) : (
                <span className="mt-2.5 inline-block rounded-full bg-[#F1F1EC] px-2 py-0.5 text-xs font-semibold text-[#3D4246]">
                  Listed MSRP
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      <p data-reveal className="mt-6 flex max-w-[760px] items-start gap-2.5 text-sm leading-normal text-[#5F6468]">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="mt-0.5 h-4 w-4 shrink-0"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
        </svg>
        <span>
          Photos are from the line sheet. The CSV holds the text fields, not
          images, so you add photos in Shopify before publishing.
        </span>
      </p>
    </div>
  );
}
