import React from "react";
import ProfileView from "./ProfileView";

export default function StudentProfile() {
  const user = JSON.parse(localStorage.getItem("authUser") || "{}");
  return <ProfileView forcedUserId={user.id} />;
}
