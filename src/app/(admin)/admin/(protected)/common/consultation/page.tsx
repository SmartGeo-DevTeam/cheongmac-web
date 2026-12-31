import {requireAdmin} from '@/app/_lib/auth/admin-authorization.server';
import {adminQuestions,clinicianChoices} from '@/app/_lib/admin/common/consultation/queries.server';
import {findClinicians} from '@/app/_lib/admin/common/consultation/actions';
import Manager from '@/app/_ui/admin/common/consultation/manager';
import Accounts from '@/app/_ui/admin/common/consultation/accounts';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/app/_components/shadcn/tabs';
export default async function Page(){
 const canLink=(await requireAdmin()).role==='super_admin';
 const [rows,choices,accounts]=await Promise.all([adminQuestions(),clinicianChoices(canLink),canLink?findClinicians(''):null]);
 const list=<Manager rows={rows} choices={choices.filter(d=>d.status==='active'&&d.user_id).map(({name,id})=>({name,id}))}/>;
 return <section className="space-y-5 min-w-0"><h1 className="text-2xl font-semibold">의학상담</h1>
 {canLink?<Tabs defaultValue="list" className="gap-5">
  <TabsList><TabsTrigger value="list">상담 목록</TabsTrigger><TabsTrigger value="accounts">의료진 권한</TabsTrigger></TabsList>
  <TabsContent value="list" className="min-w-0">{list}</TabsContent>
  <TabsContent value="accounts"><Accounts choices={choices} initial={accounts}/></TabsContent>
 </Tabs>:list}</section>
}
