import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const AuthForms = () => {
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [logged, setLogged] = useState(false);
  
   const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const response = await fetch("http://localhost:3000/profile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    });

    const data = await response.text(); // or .json()
    console.log(data);
    setLogged(true);
  };
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {
        logged ? (<div className="text-center">
          <h2 className="text-2xl font-bold mb-4">You are logged in!</h2>
          <p className="mb-4">Welcome back, {formData.username}.</p>
          <Button onClick={() => setLogged(false)}>Log Out</Button>
        </div>) : (<Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Welcome to StyleMe</CardTitle>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Sign Up</TabsTrigger>
            </TabsList>

            {/* Login Form */}
            <TabsContent value="login">
              <form className="space-y-4 mt-6" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" placeholder="Email" onChange={(e) => setFormData({ ...formData, username: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input type="password" placeholder="Password" onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />
                </div>
                <Button type="submit" className="w-full">Sign In</Button>
              </form>
            </TabsContent>

            {/* Register Form */}
            {/* <TabsContent value="register">
              <form className="space-y-4 mt-6">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input type="text" placeholder="Full Name" required />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" placeholder="Email" required />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input type="password" placeholder="Password" required />
                </div>
                <div className="space-y-2">
                  <Label>Confirm Password</Label>
                  <Input type="password" placeholder="Confirm Password" required />
                </div>
                <Button type="submit" className="w-full">Create Account</Button>
              </form>
            </TabsContent> */}
          </Tabs>
        </CardContent>
      </Card>)
      }
      
    </div>
  );
};
