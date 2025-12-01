import Image from "next/image";
import Link from "next/link";

import logoBird from "@/public/images/bird_1_john_hutchison.png";
import NotificationCard from "../libraries/components/NotificationCard";
import VettingFormClient from "./VettingPage";
import { getVettingRecords } from "./actions";

const Vetting = async () => {
  // Fetch vetting records
  const records = await getVettingRecords();

  // Debug: Log the records to see what we're getting
  console.log("Vetting records:", records);
  console.log("Records length:", records?.length);
  return (
    <main className="containerMain">
      <p className="heading">BirdMark Vetting of Leg Flag Submissions</p>

      <div className="containerRow gap-8">
        <Image src={logoBird} alt="bird" width={250} height={136} />
        <div>
          <p className="pb-4">
            This page explains the vetting process for submitted sightings.The
            vetting system draws on the valuable knowledge and time of Citizen
            Scientists to help us verify the thousands of submissions sent to
            BirdMark from around the world. Taking your time, please analyze the
            images and input your observation details as best as you can. For
            help guides, visit the{" "}
            <Link href="/vetting/help" className="text-bm_blue">
              Help Section
            </Link>
            .
          </p>

          <p className="pb-4">
            We thank you immensely for your participation in the Birdmark
            vetting program; we couldn't do it without you!
          </p>

          <p className="pb-4">
            For questions, contact us at:{" "}
            {process.env.NEXT_PUBLIC_BIRDMARK_CONTACT_EMAIL ||
              "example@birdmark.org"}
          </p>
        </div>
      </div>

      <NotificationCard notification="Please ensure your data is accurate before submitting." />

      {/* Vetting Info Section */}
      <div className="containerRow">
        <p className="headingStep">Observation Vetting</p>
      </div>

      {/* Vetting Table Section */}
      <VettingFormClient records={records} />
    </main>
  );
};

export default Vetting;
