import React from "react";
import ProfileView from "./ProfileView";

export default function AlumniProfile() {
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  return <ProfileView forcedUserId={user.id} />;
}
