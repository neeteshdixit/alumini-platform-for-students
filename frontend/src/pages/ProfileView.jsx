import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AppNavbar from "../components/common/AppNavbar";
import ProfileHeader from "../components/profile/ProfileHeader";
import ExperienceSection from "../components/profile/ExperienceSection";
import PostCard from "../components/feed/PostCard";
import CollegeSuggestionsWidget from "../components/network/CollegeSuggestionsWidget";
import NetworkListModal from "../components/profile/NetworkListModal";
import DeleteAccountModal from "../components/common/DeleteAccountModal";
import { useToast } from "../components/common/ToastProvider";
import { useRealtime } from "../context/RealtimeContext";

export default function ProfileView({ forcedUserId = null }) {
  const { userId: paramUserId } = useParams();
  const { showToast } = useToast();
  const { subscribeEvent } = useRealtime();
  const loggedInUser = JSON.parse(localStorage.getItem("authUser") || "{}");

  const targetUserId = Number(forcedUserId || paramUserId || loggedInUser.id);
  const isOwnProfile = targetUserId === loggedInUser.id;

  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const [networkModal, setNetworkModal] = useState({
    isOpen: false,
    mode: "connections",
    title: "Connections",
    users: [],
    loading: false,
  });

  const loadFullProfile = useCallback(async () => {
    if (!targetUserId) return;
    try {
      const res = await fetch(
        `http://localhost:8080/api/profile/${targetUserId}/full?viewerId=${loggedInUser.id || ""}`
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setProfileData(data.data);
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
    } finally {
      setIsLoading(false);
    }
  }, [targetUserId, loggedInUser.id]);

  useEffect(() => {
    setIsLoading(true);
    loadFullProfile();
  }, [loadFullProfile]);

  useEffect(() => {
    const unsubNet = subscribeEvent("network-update", () => {
      loadFullProfile();
    });
    const unsubFeed = subscribeEvent("feed-update", () => {
      loadFullProfile();
    });
    return () => {
      unsubNet();
      unsubFeed();
    };
  }, [subscribeEvent, loadFullProfile]);

  const openNetworkModal = async (mode) => {
    const title =
      mode === "connections" ? "Connections" : mode === "followers" ? "Followers" : "Following";
    setNetworkModal({ isOpen: true, mode, title, users: [], loading: true });
    try {
      const endpoint =
        mode === "connections"
          ? `http://localhost:8080/api/connections/list/${targetUserId}`
          : mode === "followers"
          ? `http://localhost:8080/api/follows/followers/${targetUserId}`
          : `http://localhost:8080/api/follows/following/${targetUserId}`;
      const res = await fetch(endpoint);
      const data = await res.json();
      setNetworkModal((prev) => ({
        ...prev,
        users: res.ok && data.success ? data.data || [] : [],
        loading: false,
      }));
    } catch (err) {
      setNetworkModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleConnect = async () => {
    try {
      const res = await fetch("http://localhost:8080/api/connections/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderId: loggedInUser.id, receiverId: targetUserId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Connection request sent!", "success");
        loadFullProfile();
      } else {
        showToast(data.message || "Failed to send request.", "error");
      }
    } catch (err) {
      showToast("Backend connection failed.", "error");
    }
  };

  const handleCancelRequest = async () => {
    if (!profileData?.connectionRequestId) return;
    try {
      const res = await fetch(
        `http://localhost:8080/api/connections/cancel/${profileData.connectionRequestId}?userId=${loggedInUser.id}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Connection request cancelled.", "info");
        loadFullProfile();
      } else {
        showToast(data.message || "Failed to cancel request.", "error");
      }
    } catch (err) {
      showToast("Backend connection failed.", "error");
    }
  };

  const handleRespondRequest = async (action) => {
    if (!profileData?.connectionRequestId) return;
    try {
      const res = await fetch("http://localhost:8080/api/connections/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: profileData.connectionRequestId,
          currentUserId: loggedInUser.id,
          action,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, "success");
        loadFullProfile();
      } else {
        showToast(data.message || "Failed to respond.", "error");
      }
    } catch (err) {
      showToast("Backend connection failed.", "error");
    }
  };

  const handleRemoveConnection = async (peerIdToRemove = targetUserId) => {
    try {
      const res = await fetch(
        `http://localhost:8080/api/connections/remove?user1=${loggedInUser.id}&user2=${peerIdToRemove}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Connection removed.", "info");
        setNetworkModal((prev) => ({
          ...prev,
          users: prev.users.filter((u) => u.id !== peerIdToRemove),
        }));
        loadFullProfile();
      } else {
        showToast(data.message || "Could not remove connection.", "error");
      }
    } catch (err) {
      showToast("Backend connection failed.", "error");
    }
  };

  const handleToggleFollow = async (targetId = targetUserId) => {
    try {
      const res = await fetch(
        `http://localhost:8080/api/follows/toggle?followerId=${loggedInUser.id}&followingId=${targetId}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, "success");
        setNetworkModal((prev) => ({
          ...prev,
          users: prev.mode === "following" ? prev.users.filter((u) => u.id !== targetId) : prev.users,
        }));
        loadFullProfile();
      }
    } catch (err) {
      showToast("Could not update follow status.", "error");
    }
  };

  const userObj = profileData?.user || (isOwnProfile ? loggedInUser : {});
  const completion = profileData?.profileCompletion;
  const userPosts = profileData?.posts || [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 animate-pulse space-y-4">
            <div className="h-40 bg-slate-200 rounded-xl" />
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-4 bg-slate-100 rounded w-1/2" />
          </div>
        ) : !profileData?.user ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
            <span className="text-4xl block">👤</span>
            <h2 className="text-lg font-extrabold text-slate-800">Profile not found</h2>
            <p className="text-xs text-slate-500">This user account may no longer exist.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Main Column */}
            <div className="lg:col-span-8 space-y-6">
              <ProfileHeader
                user={userObj}
                isOwnProfile={isOwnProfile}
                connectionsCount={profileData.connectionsCount || 0}
                followersCount={profileData.followersCount || 0}
                followingCount={profileData.followingCount || 0}
                postsCount={profileData.postsCount || 0}
                connectionStatus={profileData.connectionStatus || "NONE"}
                isFollowing={!!profileData.isFollowing}
                onOpenNetworkList={openNetworkModal}
                onConnect={handleConnect}
                onCancelRequest={handleCancelRequest}
                onRespondRequest={handleRespondRequest}
                onRemoveConnection={() => handleRemoveConnection(targetUserId)}
                onToggleFollow={() => handleToggleFollow(targetUserId)}
                onProfileUpdated={() => loadFullProfile()}
              />

              <ExperienceSection userId={targetUserId} readOnly={!isOwnProfile} />

              {/* User Posts Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Posts by {userObj.fullName} ({userPosts.length})
                  </h2>
                </div>
                {userPosts.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                    No posts published yet.
                  </div>
                ) : (
                  userPosts.map((p) => (
                    <PostCard
                      key={p.id}
                      post={p}
                      currentUserId={loggedInUser.id}
                      isFollowing={!!profileData.isFollowing}
                      onToggleFollow={() => handleToggleFollow(p.author?.id)}
                      onPostUpdated={() => loadFullProfile()}
                      onPostDeleted={() => loadFullProfile()}
                      onRepostCreated={() => loadFullProfile()}
                    />
                  ))
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Profile Completion Indicator (Own Profile Only) */}
              {isOwnProfile && completion && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900">Profile Strength</h3>
                    <span className="text-xs font-black text-blue-700">{completion.percentage}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        completion.percentage >= 85
                          ? "bg-emerald-500"
                          : completion.percentage >= 50
                          ? "bg-blue-600"
                          : "bg-amber-500"
                      }`}
                      style={{ width: `${completion.percentage}%` }}
                    />
                  </div>
                  {completion.missing && completion.missing.length > 0 ? (
                    <div className="text-[11px] text-slate-500 space-y-1">
                      <p className="font-semibold text-slate-700">Complete your profile by adding:</p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {completion.missing.slice(0, 3).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-emerald-700">
                      🌟 All-Star Profile! Your profile is 100% complete.
                    </p>
                  )}
                </div>
              )}

              {/* Credential Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
                  <span>{userObj.role === "ALUMNI" ? "Alumni Credential" : "Academic Record"}</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                    {userObj.role}
                  </span>
                </h3>
                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 uppercase font-bold block mb-0.5">Institution</span>
                    <p className="font-semibold text-slate-800 text-sm">🏛️ {userObj.college}</p>
                  </div>
                  {userObj.role === "ALUMNI" ? (
                    <>
                      <div>
                        <span className="text-slate-400 uppercase font-bold block mb-0.5">Company</span>
                        <p className="font-semibold text-slate-800 text-sm">🏢 {userObj.company || "Not Specified"}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 uppercase font-bold block mb-0.5">Designation</span>
                        <p className="font-semibold text-slate-800 text-sm">💼 {userObj.designation || "Alumnus"}</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <span className="text-slate-400 uppercase font-bold block mb-0.5">Branch</span>
                        <p className="font-semibold text-slate-800 text-sm">{userObj.branch || "Not Specified"}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 uppercase font-bold block mb-0.5">Roll Number</span>
                        <p className="font-semibold text-slate-800 text-sm">{userObj.rollNumber || "Not Provided"}</p>
                      </div>
                    </>
                  )}
                  <div>
                    <span className="text-slate-400 uppercase font-bold block mb-0.5">Email</span>
                    <p className="font-semibold text-slate-800 text-sm break-all">{userObj.email}</p>
                  </div>
                </div>
              </div>

              <CollegeSuggestionsWidget
                currentUserId={loggedInUser.id}
                collegeName={loggedInUser.college}
                limit={4}
              />

              {isOwnProfile && (
                <div className="bg-white rounded-2xl border border-red-200 p-5 shadow-xs space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900">Account & Security</h3>
                  <div className="flex flex-col gap-2">
                    <Link
                      to="/security"
                      className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold text-center"
                    >
                      🛡️ Manage Trusted Devices
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteModalOpen(true)}
                      className="w-full py-2 px-3 rounded-xl bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 text-xs font-bold transition-colors cursor-pointer"
                    >
                      🗑️ Delete My Account
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </main>

      <NetworkListModal
        isOpen={networkModal.isOpen}
        title={networkModal.title}
        mode={networkModal.mode}
        users={networkModal.users}
        isLoading={networkModal.loading}
        isOwnProfile={isOwnProfile}
        onClose={() => setNetworkModal((prev) => ({ ...prev, isOpen: false }))}
        onRemoveConnection={handleRemoveConnection}
        onUnfollow={handleToggleFollow}
      />

      {isOwnProfile && (
        <DeleteAccountModal
          isOpen={deleteModalOpen}
          user={userObj}
          onClose={() => setDeleteModalOpen(false)}
        />
      )}
    </div>
  );
}
