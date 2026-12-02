import React, { MouseEvent } from 'react';

import { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';

import CheckBoxList, {
  CheckBoxListPageProps,
} from '../../../../../components/admin/checkbox-list';
import {
  HorizontalNav,
  HorizontalNavItem,
} from '../../../../../components/admin/HorizontalNav';
import MedicalDetail from '../../../../../components/admin/medical-details';
import { ButtonLink } from '../../../../../components/button';
import { HeadingOne } from '../../../../../components/content/headings';
import Paragraph from '../../../../../components/content/paragraph';
import Layout from '../../../../../components/layout/staff-layout';
import { Application, Applicant } from '../../../../../domain/HousingApi';
import { authorizeStaffPage } from '../../../../../lib/auth/page';
import { UserContext } from '../../../../../lib/contexts/user-context';
import { getApplication } from '../../../../../lib/gateways/applications-api';
import {
  addressHistoryCheckboxList,
  currentAccomodationCheckboxList,
  employmentCheckboxList,
  immigrationStatusCheckboxList,
  incomeAndSavingsCheckboxList,
  personalDetailsCheckboxList,
  residentialStatusCheckboxList,
  situationCheckboxList,
} from '../../../../../lib/utils/checkboxListData';
import {
  StaffUserWithPermissions,
  canViewSensitiveApplication,
  hasReadOnlyPermissionOnly,
} from '../../../../../lib/auth/staff';
import Custom404 from '../../../../404';

interface PageProps {
  user: StaffUserWithPermissions;
  data: Application;
  person: string;
  evidenceLink: string;
}

function buildEvidenceStoreDeeplinkUrl(
  evidenceLink: string,
  applicant: Applicant | undefined,
): string {
  const encodeParam = (value: string) => encodeURIComponent(value.trim());
  const fullName = `${encodeParam(applicant?.person?.firstName ?? '')}%20${encodeParam(
    applicant?.person?.surname ?? '',
  )}`;

  return `${evidenceLink}/deeplink?searchTerm=${fullName}&groupId=${encodeParam(
    applicant?.person?.id ?? '',
  )}&name=${fullName}&phone=${encodeParam(
    applicant?.contactInformation?.phoneNumber ?? '',
  )}&email=${encodeParam(applicant?.contactInformation?.emailAddress ?? '')}`;
}

export default function ApplicationPersonPage({
  user,
  data,
  person,
  evidenceLink,
}: PageProps): JSX.Element {
  const isMainApplicant = data.mainApplicant?.person?.id === person;
  const applicant = isMainApplicant
    ? data.mainApplicant
    : data.otherMembers?.find((x) => x.person?.id === person);

  const index = data.otherMembers?.findIndex((x) => {
    return x.person?.id === person;
  });

  const router = useRouter();
  const tabParam = router.query.tab;
  const activeNavItem =
    (Array.isArray(tabParam) ? tabParam[0] : tabParam) ?? 'identity';

  const handleSelectNavItem = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    // Using currentTarget so clicks on text still read the button's name
    const { name } = event.currentTarget;
    router.push({ query: { ...router.query, tab: name } }, undefined, {
      shallow: true,
    });
  };

  const personalDetails = personalDetailsCheckboxList(applicant);
  const immigrationStatus = immigrationStatusCheckboxList(applicant);
  const residentialStatus = residentialStatusCheckboxList(applicant);
  const addressHistory = addressHistoryCheckboxList(applicant);
  const currentAccomodation = currentAccomodationCheckboxList(applicant);
  const situation = situationCheckboxList(applicant);
  const employment = employmentCheckboxList(applicant);
  const incomeAndSavings = incomeAndSavingsCheckboxList(applicant);
  const userHasReadOnlyPermissionOnly = hasReadOnlyPermissionOnly(user);

  const viewDocumentsUrl = evidenceLink
    ? buildEvidenceStoreDeeplinkUrl(evidenceLink, applicant)
    : undefined;

  return (
    <>
      {data?.id ? (
        <UserContext.Provider value={{ user }}>
          <Layout>
            {data.sensitiveData &&
            data.assignedTo &&
            !canViewSensitiveApplication(data.assignedTo, user) ? (
              <>
                <h2>Access denied</h2>
                <Paragraph>You are unable to view this application.</Paragraph>
              </>
            ) : (
              <>
                <div className="govuk-grid-row">
                  <div className="govuk-grid-column-two-thirds">
                    <HeadingOne
                      content={
                        isMainApplicant
                          ? 'Review main applicant'
                          : 'Review household member'
                      }
                    />
                    <h2 className="lbh-caption-xl lbh-caption govuk-!-margin-top-1">
                      {applicant?.person?.firstName}{' '}
                      {applicant?.person?.surname}
                    </h2>
                  </div>
                  <div
                    className="govuk-grid-column-one-third"
                    style={{ textAlign: 'right' }}
                  >
                    {!userHasReadOnlyPermissionOnly && viewDocumentsUrl ? (
                      <ButtonLink
                        href={viewDocumentsUrl}
                        target="_blank"
                        rel="noreferrer"
                        dataTestId="test-view-documents-button"
                      >
                        View Documents
                      </ButtonLink>
                    ) : null}
                  </div>
                </div>

                <HorizontalNav spaced>
                  <HorizontalNavItem
                    handleSelectNavItem={handleSelectNavItem}
                    itemName="identity"
                    isActive={activeNavItem === 'identity'}
                  >
                    Identity
                  </HorizontalNavItem>
                  <HorizontalNavItem
                    handleSelectNavItem={handleSelectNavItem}
                    itemName="livingsituation"
                    isActive={activeNavItem === 'livingsituation'}
                  >
                    Living Situation
                  </HorizontalNavItem>
                  <HorizontalNavItem
                    handleSelectNavItem={handleSelectNavItem}
                    itemName="money"
                    isActive={activeNavItem === 'money'}
                    dataTestId="test-applicant-money-section-navigation"
                  >
                    Money
                  </HorizontalNavItem>
                  <HorizontalNavItem
                    handleSelectNavItem={handleSelectNavItem}
                    itemName="health"
                    isActive={activeNavItem === 'health'}
                    dataTestId="test-applicant-health-section-navigation"
                  >
                    Health
                  </HorizontalNavItem>
                  {/*
                  <HorizontalNavItem
                    handleSelectNavItem={handleSelectNavItem}
                    itemName="checklist"
                    isActive={activeNavItem === 'checklist'}
                  >
                    Checklist
                  </HorizontalNavItem>
                  */}
                </HorizontalNav>

                {activeNavItem === 'identity' && (
                  <>
                    <CheckBoxList
                      {...(personalDetails as CheckBoxListPageProps)}
                    />
                    <CheckBoxList
                      {...(immigrationStatus as CheckBoxListPageProps)}
                    />
                  </>
                )}
                {activeNavItem === 'livingsituation' && (
                  <>
                    <CheckBoxList
                      {...(residentialStatus as CheckBoxListPageProps)}
                    />
                    <CheckBoxList
                      {...(addressHistory as CheckBoxListPageProps)}
                    />
                    <CheckBoxList
                      {...(currentAccomodation as CheckBoxListPageProps)}
                    />
                    <CheckBoxList {...(situation as CheckBoxListPageProps)} />
                  </>
                )}
                {activeNavItem === 'money' && (
                  <>
                    <CheckBoxList {...(employment as CheckBoxListPageProps)} />
                    <CheckBoxList
                      {...(incomeAndSavings as CheckBoxListPageProps)}
                    />
                  </>
                )}
                {activeNavItem === 'health' && (
                  <MedicalDetail data={data} memberIndex={index ?? -1} />
                )}
                {activeNavItem === 'checklist' && <h3>checklist</h3>}
              </>
            )}
          </Layout>
        </UserContext.Provider>
      ) : (
        <Custom404 />
      )}
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const authorization = await authorizeStaffPage(context);
  if ('redirect' in authorization) return authorization;
  const { user } = authorization;

  const { id, person } = context.params as {
    id: string;
    person: string;
  };

  const data = await getApplication(id, context.req);
  if (!data) {
    return {
      notFound: true,
    };
  }

  const evidenceLink = process.env.EVIDENCE_STORE_URL || null;
  return { props: { user, data, person, evidenceLink } };
};
