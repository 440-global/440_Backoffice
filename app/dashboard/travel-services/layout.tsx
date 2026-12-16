import { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Travel Services",
};

type Props = {
  children: React.ReactNode;
};

const TravelLayout = ({ children }: Props) => {
  return <div>{children}</div>;
};

export default TravelLayout;
