import type { Icon } from "phosphor-react-native";
import { AirplaneTiltIcon } from "phosphor-react-native/src/icons/AirplaneTilt";
import { BarbellIcon } from "phosphor-react-native/src/icons/Barbell";
import { BasketIcon } from "phosphor-react-native/src/icons/Basket";
import { BookIcon } from "phosphor-react-native/src/icons/Book";
import { BriefcaseIcon } from "phosphor-react-native/src/icons/Briefcase";
import { BuildingsIcon } from "phosphor-react-native/src/icons/Buildings";
import { BusIcon } from "phosphor-react-native/src/icons/Bus";
import { CarIcon } from "phosphor-react-native/src/icons/Car";
import { CoffeeIcon } from "phosphor-react-native/src/icons/Coffee";
import { CreditCardIcon } from "phosphor-react-native/src/icons/CreditCard";
import { DeviceMobileIcon } from "phosphor-react-native/src/icons/DeviceMobile";
import { DotsThreeCircleIcon } from "phosphor-react-native/src/icons/DotsThreeCircle";
import { DropIcon } from "phosphor-react-native/src/icons/Drop";
import { FilmSlateIcon } from "phosphor-react-native/src/icons/FilmSlate";
import { FirstAidKitIcon } from "phosphor-react-native/src/icons/FirstAidKit";
import { ForkKnifeIcon } from "phosphor-react-native/src/icons/ForkKnife";
import { GameControllerIcon } from "phosphor-react-native/src/icons/GameController";
import { GasPumpIcon } from "phosphor-react-native/src/icons/GasPump";
import { GiftIcon } from "phosphor-react-native/src/icons/Gift";
import { GraduationCapIcon } from "phosphor-react-native/src/icons/GraduationCap";
import { HamburgerIcon } from "phosphor-react-native/src/icons/Hamburger";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { HouseIcon } from "phosphor-react-native/src/icons/House";
import { LaptopIcon } from "phosphor-react-native/src/icons/Laptop";
import { LightningIcon } from "phosphor-react-native/src/icons/Lightning";
import { MoneyIcon } from "phosphor-react-native/src/icons/Money";
import { MusicNotesIcon } from "phosphor-react-native/src/icons/MusicNotes";
import { PawPrintIcon } from "phosphor-react-native/src/icons/PawPrint";
import { PillIcon } from "phosphor-react-native/src/icons/Pill";
import { PlusCircleIcon } from "phosphor-react-native/src/icons/PlusCircle";
import { ShoppingBagIcon } from "phosphor-react-native/src/icons/ShoppingBag";
import { ShoppingCartIcon } from "phosphor-react-native/src/icons/ShoppingCart";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { TrainIcon } from "phosphor-react-native/src/icons/Train";
import { TrendUpIcon } from "phosphor-react-native/src/icons/TrendUp";
import { TShirtIcon } from "phosphor-react-native/src/icons/TShirt";
import { WifiHighIcon } from "phosphor-react-native/src/icons/WifiHigh";

/*
 * Category icons drawn with Phosphor's duotone style: a bold outline plus a
 * soft fill in the same colour. Each icon is imported from its own file so
 * the bundle only carries these, not all ~1,500 Phosphor icons.
 *
 * The keys are what the API stores in `category.icon`. They began life as
 * Ionicons names, and are kept so existing categories need no migration.
 */
const ICONS = {
  "restaurant-outline": { Icon: ForkKnifeIcon, label: "Restaurant" },
  "fast-food-outline": { Icon: HamburgerIcon, label: "Fast food" },
  "cafe-outline": { Icon: CoffeeIcon, label: "Cafe" },
  "cart-outline": { Icon: ShoppingCartIcon, label: "Shopping cart" },
  "basket-outline": { Icon: BasketIcon, label: "Basket" },
  "bus-outline": { Icon: BusIcon, label: "Bus" },
  "train-outline": { Icon: TrainIcon, label: "Metro" },
  "car-outline": { Icon: CarIcon, label: "Car" },
  "fuel-outline": { Icon: GasPumpIcon, label: "Fuel" },
  "airplane-outline": { Icon: AirplaneTiltIcon, label: "Flight" },
  "bag-handle-outline": { Icon: ShoppingBagIcon, label: "Shopping bag" },
  "shirt-outline": { Icon: TShirtIcon, label: "Clothes" },
  "home-outline": { Icon: HouseIcon, label: "Home" },
  "flash-outline": { Icon: LightningIcon, label: "Electricity" },
  "water-outline": { Icon: DropIcon, label: "Water" },
  "wifi-outline": { Icon: WifiHighIcon, label: "Internet" },
  "phone-portrait-outline": { Icon: DeviceMobileIcon, label: "Phone" },
  "heart-outline": { Icon: HeartIcon, label: "Health" },
  "medkit-outline": { Icon: FirstAidKitIcon, label: "First aid" },
  "pill-outline": { Icon: PillIcon, label: "Medicine" },
  "fitness-outline": { Icon: BarbellIcon, label: "Fitness" },
  "film-outline": { Icon: FilmSlateIcon, label: "Movies" },
  "game-controller-outline": { Icon: GameControllerIcon, label: "Games" },
  "musical-notes-outline": { Icon: MusicNotesIcon, label: "Music" },
  "book-outline": { Icon: BookIcon, label: "Books" },
  "school-outline": { Icon: GraduationCapIcon, label: "Education" },
  "gift-outline": { Icon: GiftIcon, label: "Gifts" },
  "paw-outline": { Icon: PawPrintIcon, label: "Pets" },
  "briefcase-outline": { Icon: BriefcaseIcon, label: "Work" },
  "laptop-outline": { Icon: LaptopIcon, label: "Laptop" },
  "trending-up-outline": { Icon: TrendUpIcon, label: "Investments" },
  "cash-outline": { Icon: MoneyIcon, label: "Cash" },
  "card-outline": { Icon: CreditCardIcon, label: "Card" },
  "business-outline": { Icon: BuildingsIcon, label: "Office" },
  "pricetag-outline": { Icon: TagIcon, label: "Tag" },
  "ellipsis-horizontal-circle-outline": { Icon: DotsThreeCircleIcon, label: "Other" },
  "add-circle-outline": { Icon: PlusCircleIcon, label: "Add" },
} satisfies Record<string, { Icon: Icon; label: string }>;

export type CategoryIconName = keyof typeof ICONS;

/** Every icon a category can use, in the order the icon picker shows them. */
export const CATEGORY_ICON_NAMES = (Object.keys(ICONS) as CategoryIconName[]).filter(
  // "Add" is only for the "+ New" chip, not a category of its own.
  (name) => name !== "add-circle-outline",
);

/** Shown when a category is missing or its stored icon is one this app version doesn't know. */
export const FALLBACK_CATEGORY_ICON: CategoryIconName = "pricetag-outline";

const lookup: Partial<Record<string, (typeof ICONS)[CategoryIconName]>> = ICONS;

/** Readable name for an icon, e.g. "Metro", for screen readers. */
export function categoryIconLabel(name: string): string {
  return (lookup[name] ?? ICONS[FALLBACK_CATEGORY_ICON]).label;
}

interface CategoryIconProps {
  name: string;
  color: string;
  size?: number;
}

/** A category's icon in Phosphor duotone. Unknown names fall back to a tag. */
export default function CategoryIcon({ name, color, size = 22 }: CategoryIconProps) {
  const { Icon } = lookup[name] ?? ICONS[FALLBACK_CATEGORY_ICON];
  // The fill is a little stronger than Phosphor's 20% default so it still
  // reads on the pale tile in the same colour that sits behind most icons.
  return <Icon weight="duotone" color={color} duotoneOpacity={0.3} size={size} />;
}
