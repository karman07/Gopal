"use client";

import OrdersList from "./OrdersList";
import ProfileDashboard from "./ProfileDashboard";
import SignInGate from "./SignInGate";
import WishlistView from "./WishlistView";

// Client wrappers so server pages never pass functions across the client boundary.
export const OrdersGate = () => <SignInGate message="Sign in to see your orders.">{({ token }) => <OrdersList token={token} />}</SignInGate>;
export const ProfileGate = () => <SignInGate message="Sign in to view your profile.">{({ token }) => <ProfileDashboard token={token} />}</SignInGate>;
export const WishlistGate = () => <SignInGate message="Sign in to see your wishlist.">{({ token }) => <WishlistView token={token} />}</SignInGate>;
