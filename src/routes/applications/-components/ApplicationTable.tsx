import { Link } from "@tanstack/react-router";
import type { ApplicationRecord, Enquiry } from "@/api/types";
import { EmptyState } from "@/components/layout/EmptyState";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

interface ApplicationTableProps {
  records: { application: ApplicationRecord; enquiry: Enquiry }[];
}

export function ApplicationTable({ records }: ApplicationTableProps) {
  if (records.length === 0) {
    return (
      <EmptyState
        title="No active application records"
        description="Accept a pending prospect handover above to begin managing external application stages."
      />
    );
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Reference</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>institution & Programme</TableHead>
            <TableHead>Owner Officer</TableHead>
            <TableHead>Processing Stage</TableHead>
            <TableHead>Processing Fee</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map(({ application, enquiry }) => (
            <TableRow key={application.id}>
              <TableCell className="font-mono text-xs font-semibold">
                {enquiry.referenceNumber}
              </TableCell>
              <TableCell>
                <p className="font-medium text-sm">{enquiry.fullName}</p>
                <p className="text-xs text-muted-foreground">{enquiry.email}</p>
              </TableCell>
              <TableCell>
                <p className="text-sm">
                  {enquiry.universityName ?? enquiry.destinationCountry}
                </p>
                <p className="text-xs text-muted-foreground">
                  {enquiry.programmeInterest}
                </p>
              </TableCell>
              <TableCell className="text-sm">
                {application.ownerAdminName}
              </TableCell>
              <TableCell>
                <StatusBadge status={application.processingStatus} />
              </TableCell>
              <TableCell>
                <StatusBadge
                  status={
                    application.applicationPaymentStatus ?? "NOT_REQUESTED"
                  }
                />
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatDate(application.updatedAt)}
              </TableCell>
              <TableCell className="text-right">
                <Button asChild size="sm" variant="accent">
                  <Link to="/applications/$id" params={{ id: application.id }}>
                    Update Progress
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
